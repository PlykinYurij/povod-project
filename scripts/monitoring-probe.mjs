import { statfs } from "node:fs/promises";
import { get } from "node:http";
import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const requestIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const responseLimit = 64 * 1024;

async function smallJson(response) {
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of response) {
      size += chunk.byteLength;
      if (size > responseLimit) return undefined;
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return undefined;
  }
}

function getLocalResponse(port, path) {
  return new Promise((resolveResponse, reject) => {
    // Bypass the global agent so environment proxy settings cannot reroute the probe.
    const request = get(
      {
        host: "127.0.0.1",
        port,
        path,
        agent: false,
        signal: AbortSignal.timeout(5000),
      },
      resolveResponse,
    );
    request.once("error", reject);
  });
}

async function checkHttp(port, path, name, matches) {
  const started = performance.now();
  try {
    const response = await getLocalResponse(port, path);
    const body = await smallJson(response);
    const requestId = body?.error?.requestId;
    return {
      name,
      state: response.statusCode === 200 && matches(body) ? "ok" : "alert",
      httpStatus: response.statusCode,
      durationMs: Math.ceil(performance.now() - started),
      ...(typeof requestId === "string" && requestIdPattern.test(requestId)
        ? { requestId }
        : {}),
    };
  } catch {
    return {
      name,
      state: "alert",
      reason: "transport",
      durationMs: Math.ceil(performance.now() - started),
    };
  }
}

async function checkDisk(path, minimumFreePercent) {
  try {
    const { bavail, blocks } = await statfs(path, { bigint: true });
    if (blocks < 1n) throw new Error("Unknown filesystem capacity");
    const hundredths = (10000n * bavail) / blocks;
    return {
      name: "filesystem",
      state: hundredths < BigInt(minimumFreePercent * 100) ? "alert" : "ok",
      freePercent: Number(hundredths) / 100,
      minimumFreePercent,
    };
  } catch {
    return {
      name: "filesystem",
      state: "alert",
      reason: "statfs",
      minimumFreePercent,
    };
  }
}

export async function probe({
  port = 3001,
  minimumFreePercent = 10,
  diskPath = ".",
} = {}) {
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid local port");
  if (
    !Number.isInteger(minimumFreePercent) ||
    minimumFreePercent < 0 ||
    minimumFreePercent > 100
  )
    throw new Error("Invalid free disk percentage");
  const checks = await Promise.all([
    checkHttp(port, "/health", "api-liveness", (body) => body?.status === "ok"),
    checkHttp(
      port,
      "/api/v1/templates",
      "catalog-db-read",
      (body) => Array.isArray(body?.items) && Array.isArray(body?.categories),
    ),
    checkDisk(diskPath, minimumFreePercent),
  ]);
  return {
    observedAt: new Date().toISOString(),
    ok: checks.every(({ state }) => state === "ok"),
    checks,
  };
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const [port, diskPath, minimumFreePercent, ...extra] =
      process.argv.slice(2);
    if (extra.length) throw new Error("Invalid probe arguments");
    const result = await probe({
      port: port === undefined ? undefined : Number(port),
      diskPath,
      minimumFreePercent:
        minimumFreePercent === undefined
          ? undefined
          : Number(minimumFreePercent),
    });
    console.log(JSON.stringify(result));
    if (!result.ok) process.exitCode = 1;
  } catch {
    console.error(
      "Usage: node scripts/monitoring-probe.mjs [localPort] [diskPath] [minimumFreePercent]",
    );
    process.exitCode = 2;
  }
}
