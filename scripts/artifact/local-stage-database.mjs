import { execFile, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

const exec = promisify(execFile);
const database = "povod_stage";
const reader = "povod_catalog";
const image = "postgres:17.12-bookworm";
const endpoints = new Set([
  "npipe:////./pipe/docker_engine",
  "npipe:////./pipe/dockerDesktopLinuxEngine",
  "unix:///var/run/docker.sock",
]);

async function localDockerHost() {
  if (process.env.DOCKER_HOST || process.env.DOCKER_CONTEXT) {
    throw new Error(
      "Clear DOCKER_HOST and DOCKER_CONTEXT before running the local stage",
    );
  }
  try {
    const options = { timeout: 5000, windowsHide: true };
    const { stdout: current } = await exec(
      "docker",
      ["context", "show"],
      options,
    );
    const { stdout } = await exec(
      "docker",
      [
        "context",
        "inspect",
        "--format",
        "{{.Endpoints.docker.Host}}",
        current.trim(),
      ],
      options,
    );
    if (endpoints.has(stdout.trim())) return stdout.trim();
  } catch {}
  throw new Error(
    "The database stage requires a supported local Docker socket",
  );
}

function docker(endpoint, args, { input, env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", ["--host", endpoint, ...args], {
      windowsHide: true,
      env,
      signal: AbortSignal.timeout(60000),
      stdio: ["pipe", "pipe", "ignore"],
    });
    const output = [];
    const failure = () =>
      reject(new Error("Local Docker database step failed: " + args[0]));
    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stdin.on("error", failure);
    child.once("error", failure);
    child.once("close", (code) => {
      if (code === 0) resolve(Buffer.concat(output).toString("utf8").trim());
      else failure();
    });
    child.stdin.end(input);
  });
}

export async function startCatalogDatabase(migrations, cleanup, signal) {
  const endpoint = await localDockerHost();
  const name = "povod-stage-" + randomUUID();
  const adminPassword = randomBytes(32).toString("hex");
  const password = randomBytes(32).toString("hex");
  const run = (args, options) => docker(endpoint, args, options);
  signal.throwIfAborted();
  cleanup.push(async () => {
    const names = await run([
      "ps",
      "-a",
      "--filter",
      `name=^${name}$`,
      "--format",
      "{{.Names}}",
    ]);
    if (names.split(/\r?\n/).includes(name))
      await run(["rm", "-f", "-v", name]);
  });
  await run(
    [
      "run",
      "--rm",
      "-d",
      "--pull=never",
      "--name",
      name,
      "-p",
      "127.0.0.1::5432",
      "-e",
      "POSTGRES_PASSWORD",
      "-e",
      `POSTGRES_DB=${database}`,
      image,
    ],
    { env: { ...process.env, POSTGRES_PASSWORD: adminPassword } },
  );
  let ready = false;
  for (let attempt = 0; attempt < 60 && !ready; attempt++) {
    signal.throwIfAborted();
    ready = await run([
      "exec",
      name,
      "pg_isready",
      "-h",
      "127.0.0.1",
      "-U",
      "postgres",
      "-d",
      database,
    ]).then(
      () => true,
      () => false,
    );
    if (!ready) await delay(500, undefined, { signal });
  }
  if (!ready) throw new Error("Disposable stage database did not become ready");
  const sql = (input) =>
    run(
      [
        "exec",
        "-i",
        name,
        "psql",
        "-X",
        "-q",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "postgres",
        "-d",
        database,
        "-f",
        "-",
      ],
      { input },
    );
  const entries = (await readdir(migrations, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (
    !entries.length ||
    entries.some((entry) => !/^\d{14}_[a-z0-9_]+$/.test(entry))
  ) {
    throw new Error("Unexpected packaged migrations");
  }
  for (const entry of entries) {
    signal.throwIfAborted();
    await sql(await readFile(path.join(migrations, entry, "migration.sql")));
  }
  await sql(`
    REVOKE ALL ON DATABASE ${database} FROM PUBLIC;
    REVOKE ALL ON SCHEMA public FROM PUBLIC;
    CREATE ROLE ${reader} LOGIN PASSWORD '${password}';
    GRANT CONNECT ON DATABASE ${database} TO ${reader};
    GRANT USAGE ON SCHEMA public TO ${reader};
    GRANT SELECT ON public.template_categories, public.templates, public.template_versions TO ${reader};
  `);
  const binding = await run(["port", name, "5432/tcp"]);
  const port = /^127\.0\.0\.1:(\d{1,5})$/.exec(binding)?.[1];
  if (!port) throw new Error("Unexpected PostgreSQL publication");
  return `postgresql://${reader}:${password}@127.0.0.1:${port}/${database}`;
}
