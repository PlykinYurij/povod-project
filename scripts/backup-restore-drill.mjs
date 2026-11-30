import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

const image = "postgres:17.12-bookworm";
const marker = randomUUID();
const db = "povod_drill";
const containers = [];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
let endpoint;

function localDockerEndpoint() {
  if (process.env.DOCKER_HOST || process.env.DOCKER_CONTEXT)
    throw new Error("Clear DOCKER_HOST and DOCKER_CONTEXT before running this local drill");
  const context = execFileSync("docker", ["context", "show"], {
    encoding: "utf8", stdio: "pipe", timeout: 5000,
  }).trim();
  const host = execFileSync("docker", ["context", "inspect", "--format",
    "{{.Endpoints.docker.Host}}", context], {
    encoding: "utf8", stdio: "pipe", timeout: 5000,
  }).trim();
  if (!["npipe:////./pipe/docker_engine", "npipe:////./pipe/dockerDesktopLinuxEngine",
    "unix:///var/run/docker.sock"].includes(host))
    throw new Error("The drill requires a supported local Docker socket");
  return host;
}

function docker(args, input) {
  try {
    return execFileSync("docker", ["--host", endpoint, ...args], { input, stdio: "pipe", timeout: 60_000 });
  } catch {
    throw new Error(`Docker step failed: ${args[0]} ${args[0] === "exec" ? args[3] ?? "" : ""}`);
  }
}

async function startDatabase(role) {
  const name = `povod-backup-drill-${role}-${marker}`;
  docker(["run", "--rm", "-d", "--pull=never", "--network=none", "--name", name,
    "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "-e", `POSTGRES_DB=${db}`, image]);
  containers.push(name);
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      docker(["exec", name, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", db]);
      return name;
    } catch {
      await sleep(500);
    }
  }
  throw new Error("Disposable PostgreSQL readiness timed out");
}

function sql(container, statement) {
  return docker(["exec", "-i", container, "psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1",
    "-U", "postgres", "-d", db], statement).toString("utf8").trim();
}

function project(slug) {
  return { slug, projectId: randomUUID(), publicationId: randomUUID(), snapshotId: randomUUID(), photoId: randomUUID() };
}

function seed(container, fixture, bytes) {
  const { slug, projectId, publicationId, snapshotId, photoId } = fixture;
  const digest = hash(bytes);
  const copy = JSON.parse(readFileSync(new URL(
    "../apps/api/src/modules/templates/garden/garden-preset.ru.json", import.meta.url), "utf8"));
  const content = JSON.stringify({
    locale: "ru", themeId: "sage", copy, names: { first: "Анна", second: "Илья" },
    event: { localDate: "2030-09-12", localTime: "15:30", timeZone: "Europe/Samara" },
    venue: { name: "Сад", address: "Самара", routeUrl: null }, program: null, heroMediaId: photoId,
  }).replaceAll("'", "''");
  sql(container, `
    BEGIN;
    INSERT INTO projects (id, template_version_id, title, content, creation_key_hash, creation_payload_hash, updated_at, first_published_at)
      VALUES ('${projectId}', 'wedding-garden-v1', 'Synthetic drill', '${content}', '${digest}', '${digest}', now(), now());
    INSERT INTO publications (id, project_id, slug, visible, expires_at)
      VALUES ('${publicationId}', '${projectId}', '${slug}', true, now() + interval '90 days');
    INSERT INTO publication_snapshots (id, publication_id, project_revision, content, form_schema)
      VALUES ('${snapshotId}', '${publicationId}', 1, '${content}', 'garden_v1');
    INSERT INTO rsvp_responses (id, publication_id, form_version_id, key_hash, name, attendance, companions)
      VALUES ('${randomUUID()}', '${publicationId}', '${snapshotId}', '${digest}', 'Synthetic guest', 'yes', 0);
    INSERT INTO project_photos (id, project_id, status, upload_key_hash, sha256, mime, byte_size, width, height, updated_at)
      VALUES ('${photoId}', '${projectId}', 'PROCESSING', '${digest}', '${digest}', 'image/png', ${bytes.length}, 1, 1, now());
    COMMIT;
  `);
}

function visibility(container, projectId) {
  return sql(container, `
    SELECT count(*) FROM projects JOIN publications ON publications.project_id = projects.id
    WHERE projects.id = '${projectId}' AND deleted_at IS NULL AND visible AND expires_at > now();
  `);
}

function verifyDigest(bytes, expected, label) {
  assert.equal(hash(bytes), expected, `${label} digest mismatch`);
}

async function drill() {
  const source = await startDatabase("source");
  const migrations = new URL("../apps/api/prisma/migrations/", import.meta.url);
  const directories = readdirSync(migrations, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  for (const { name } of directories.sort((a, b) => a.name.localeCompare(b.name))) {
    sql(source, readFileSync(new URL(`${name}/migration.sql`, migrations)));
  }

  const kept = project("drill-kept");
  const removed = project("drill-removed");
  const liveMedia = new Map();
  for (const fixture of [kept, removed]) {
    const bytes = Buffer.from(`synthetic-object-${fixture.slug}`);
    seed(source, fixture, bytes);
    liveMedia.set(fixture.photoId, bytes);
  }

  // Quiescent synthetic source gives database and object copy the same cut.
  const recoveryPointUtc = new Date().toISOString();
  const recoveryPoint = performance.now();
  const dump = docker(["exec", source, "pg_dump", "-U", "postgres", "-d", db, "-Fc"]);
  const mediaArchive = JSON.stringify([...liveMedia].map(([id, bytes]) =>
    ({ id, data: bytes.toString("base64"), sha256: hash(bytes) })));
  const manifest = { database: hash(dump), media: hash(mediaArchive) };
  assert.throws(
    () => verifyDigest(Buffer.concat([dump, Buffer.from("damaged")]), manifest.database, "Database"),
    /Database digest mismatch/,
  );
  assert.throws(
    () => verifyDigest(mediaArchive + " ", manifest.media, "Media"),
    /Media digest mismatch/,
  );

  // This independent record models a deletion that happened after the backup cut.
  const deletedAt = sql(source, `UPDATE projects SET deleted_at = now()
    WHERE id = '${removed.projectId}' RETURNING deleted_at;`);
  assert.ok(deletedAt);
  assert.equal(visibility(source, removed.projectId), "0");
  liveMedia.delete(removed.photoId);

  const incidentUtc = new Date().toISOString();
  const incident = performance.now();
  const target = await startDatabase("target");
  verifyDigest(dump, manifest.database, "Database");
  verifyDigest(mediaArchive, manifest.media, "Media");
  docker(["exec", "-i", target, "pg_restore", "--exit-on-error", "--single-transaction",
    "--no-owner", "--no-privileges", "-U", "postgres", "-d", db], dump);
  const quarantine = new Map(JSON.parse(mediaArchive).map(({ id, data, sha256 }) => {
    const bytes = Buffer.from(data, "base64");
    assert.equal(hash(bytes), sha256);
    return [id, bytes];
  }));
  assert.equal(visibility(target, removed.projectId), "1");
  for (let replay = 0; replay < 2; replay++) {
    sql(target, `UPDATE projects SET deleted_at = '${deletedAt}'
      WHERE id = '${removed.projectId}' AND deleted_at IS NULL;`);
    quarantine.delete(removed.photoId);
  }
  assert.equal(visibility(target, removed.projectId), "0");
  assert.equal(visibility(target, kept.projectId), "1");
  assert.equal(sql(target, `SELECT count(*) FROM rsvp_responses
    WHERE publication_id = '${kept.publicationId}' AND form_version_id = '${kept.snapshotId}';`), "1");
  assert.equal(quarantine.size, 1);
  assert.equal(hash(quarantine.get(kept.photoId)), sql(target,
    `SELECT sha256 FROM project_photos WHERE id = '${kept.photoId}';`));
  console.log(JSON.stringify({ snapshotAt: recoveryPointUtc, incidentAt: incidentUtc,
    validatedAt: new Date().toISOString(),
    databaseArchiveBytes: dump.length, mediaArchiveBytes: Buffer.byteLength(mediaArchive),
    rpoMs: Math.ceil(incident - recoveryPoint),
    rtoMs: Math.ceil(performance.now() - incident), migrations: directories.length,
    restoredObjects: quarantine.size, deletedProjectHidden: true, deletionReplayIdempotent: true }));
}

let failed = false;
try {
  endpoint = localDockerEndpoint();
  await drill();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Backup drill failed");
  failed = true;
} finally {
  for (const name of containers.reverse()) {
    try { docker(["stop", name]); }
    catch { console.error(`Could not stop disposable container ${name}`); failed = true; }
  }
  if (failed) process.exitCode = 1;
}
