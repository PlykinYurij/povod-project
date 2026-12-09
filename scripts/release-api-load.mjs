import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { cpus, platform, release, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";
import { verifyDatabaseTarget } from "./database-safety.mjs";

const require = createRequire(import.meta.url);
const { createApplication } = require("../apps/api/dist/create-application.js");
const { createDatabaseClient } = require("../apps/api/dist/database/create-database-client.js");
const { GardenTemplateService } = require("../apps/api/dist/modules/templates/garden/garden-template.service.js");
const name = "povod-e502b-" + randomUUID();
const password = randomUUID();
const docker = (args, options = {}) =>
  execFileSync("docker", args, { encoding: "utf8", stdio: "pipe", ...options });

async function run(url) {
  await verifyDatabaseTarget(url, "test", "povod_test");
  process.env.DATABASE_URL = url;
  const client = createDatabaseClient(url);
  const app = await createApplication();
  const prefix = "synthetic-anniversary-";
  const version = "wedding-garden-v1";
  const draft = new GardenTemplateService().createDraft(version, "Synthetic load");
  const content = {
    ...draft.content,
    names: { first: "Anna", second: "Ilya" },
    event: { localDate: "2030-09-12", localTime: "15:30", timeZone: "Europe/Moscow" },
    venue: { name: "Garden", address: "Synthetic address", routeUrl: null },
  };
  const projects = Array.from({ length: 1000 }, (_, index) => ({
    id: randomUUID(),
    title: draft.title,
    templateVersionId: version,
    content,
    creationKeyHash: String(index).padStart(64, "0"),
    creationPayloadHash: "0".repeat(64),
    firstPublishedAt: new Date(),
  }));
  const publications = projects.map(({ id: projectId }, index) => ({
    id: randomUUID(),
    projectId,
    slug: prefix + index,
    visible: true,
    expiresAt: new Date(Date.now() + 3_600_000),
  }));
  try {
    await client.$transaction([
      client.project.createMany({ data: projects }),
      client.publication.createMany({ data: publications }),
      client.publicationSnapshot.createMany({
        data: publications.map(({ id: publicationId }) => ({
          publicationId, projectRevision: 1, content, formSchema: "garden_v1",
        })),
      }),
    ]);
    await app.listen(0, "127.0.0.1");
    const origin = await app.getUrl();
    const fetchSample = async (index) => {
      const endpoint = index % 5 === 0
        ? "/api/v1/templates?locale=ru"
        : "/api/v1/public/invitations/by-address/" + publications[Math.floor(index * 4 / 5) % projects.length].slug;
      const begun = performance.now();
      try {
        const response = await fetch(origin + endpoint, {
          redirect: "error", signal: AbortSignal.timeout(10_000),
        });
        await response.arrayBuffer();
        return { endpoint, ms: performance.now() - begun, status: response.status };
      } catch {
        return { endpoint, ms: performance.now() - begun, status: 0 };
      }
    };
    for (let index = 0; index < 100; index++) {
      if ((await fetchSample(index)).status !== 200) throw new Error("Warmup returned a non-200 response");
    }
    const summarize = (samples) => {
      const latencies = samples.map(({ ms }) => ms).sort((a, b) => a - b);
      const statuses = {};
      for (const { status } of samples) statuses[status] = (statuses[status] ?? 0) + 1;
      return { count: samples.length, statuses, p95Ms: Number(latencies[Math.ceil(latencies.length * 0.95) - 1].toFixed(2)) };
    };
    const requests = [];
    const start = performance.now();
    let maxDispatchDelayMs = 0;
    for (let index = 0; index < 12_000; index++) {
      const scheduled = start + index * 50;
      const remaining = scheduled - performance.now();
      if (remaining > 0) await sleep(remaining);
      maxDispatchDelayMs = Math.max(maxDispatchDelayMs, performance.now() - scheduled);
      requests.push(fetchSample(index));
    }
    const samples = await Promise.all(requests);
    const result = summarize(samples);
    console.log(JSON.stringify({
      node: process.version, os: platform() + " " + release(), cpu: cpus()[0]?.model,
      logicalCpus: cpus().length, memoryGiB: Math.round(totalmem() / 1024 ** 3),
      projects: projects.length, targetRequestsPerSecond: 20, elapsedSeconds: (performance.now() - start) / 1000,
      maxDispatchDelayMs, result,
      catalog: summarize(samples.filter(({ endpoint }) => endpoint.includes("/templates"))),
      invitations: summarize(samples.filter(({ endpoint }) => !endpoint.includes("/templates"))),
    }, null, 2));
    if (result.p95Ms > 500 || (result.count - (result.statuses[200] ?? 0)) / result.count >= 0.01)
      process.exitCode = 1;
  } finally {
    await app.close();
    await client.$disconnect();
  }
}

let started = false;
try {
  docker(["run", "--rm", "-d", "--pull=never", "--name", name, "-p", "127.0.0.1::5432", "-e", "POSTGRES_PASSWORD", "postgres:17.12-bookworm"], {
    env: { ...process.env, POSTGRES_PASSWORD: randomUUID() },
  });
  started = true;
  for (let retries = 0; ; retries++) {
    try {
      docker(["exec", name, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]);
      break;
    } catch {
      if (retries === 60) throw new Error("Disposable PostgreSQL startup timed out");
      await sleep(500);
    }
  }
  docker(["exec", "-i", name, "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: "CREATE USER povod_test PASSWORD '" + password + "';\nCREATE DATABASE povod_test OWNER povod_test;\n",
  });
  const port = docker(["port", name, "5432/tcp"]).trim().match(/^127\.0\.0\.1:(\d+)$/)?.[1];
  if (!port) throw new Error("No disposable loopback database port");
  const url = "postgresql://povod_test:" + password + "@127.0.0.1:" + port + "/povod_test";
  await verifyDatabaseTarget(url, "test", "povod_test");
  execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy", "--config", "apps/api/prisma.config.ts"], {
    env: { ...process.env, DATABASE_URL: url }, stdio: "pipe",
  });
  await run(url);
} catch (error) {
  console.error(String(error.message).replaceAll(password, "[redacted]"));
  process.exitCode = 1;
} finally {
  if (started) docker(["stop", name]);
}
