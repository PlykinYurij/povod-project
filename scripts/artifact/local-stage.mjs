import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { createServer, request as httpsRequest } from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { verifyBundle } from "./integrity.mjs";
import { startCatalogDatabase } from "./local-stage-database.mjs";

const exec = promisify(execFile);
const loopback = "127.0.0.1";
const mainHost = "app.invite.localhost";
const guestHost = "demo.invite.localhost";
const allowedHosts = new Set([loopback, "localhost", mainHost, guestHost]);
const catalogRoute = "/api/v1/templates";

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, loopback, resolve);
  });
  return server.address().port;
}

async function close(server) {
  await new Promise((resolve) => server.close(resolve));
}

function request(requester, options) {
  return new Promise((resolve, reject) => {
    const req = requester(
      { ...options, agent: false, signal: AbortSignal.timeout(3000) },
      (response) => {
        const chunks = [];
        let size = 0;
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > 8 * 1024 * 1024)
            response.destroy(new Error("Response too large"));
          else chunks.push(chunk);
        });
        response.once("error", reject);
        response.once("end", () =>
          resolve({
            status: response.statusCode,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.once("error", reject);
    req.end();
  });
}

async function awaitReady(port, route, host, child, signal) {
  for (let attempt = 0; attempt < 100; attempt++) {
    signal.throwIfAborted();
    if (child.exitCode !== null || child.signalCode !== null || !child.pid)
      throw new Error("Runtime exited before readiness");
    const result = await request(httpRequest, {
      host: loopback,
      port,
      path: route,
      headers: { host },
    }).catch(() => undefined);
    if (result?.status === 200) return;
    await delay(200, undefined, { signal });
  }
  throw new Error("Runtime did not become ready");
}

async function prepare(directory, destination, children, signal, databases) {
  const ports = {};
  const reservations = [];
  try {
    for (const component of ["web", "api"]) {
      signal.throwIfAborted();
      const root = path.join(destination, component);
      await mkdir(root, { recursive: true });
      await exec(
        "tar",
        ["-xzf", path.join(directory, component + ".tar.gz"), "-C", root],
        { windowsHide: true, signal },
      );
      const reservation = net.createServer();
      reservations.push(reservation);
      ports[component] = await listen(reservation);
    }
  } finally {
    await Promise.all(
      reservations.filter((server) => server.listening).map(close),
    );
  }
  const databaseUrl = databases
    ? await startCatalogDatabase(
        path.join(destination, "api/apps/api/prisma/migrations"),
        databases,
        signal,
      )
    : undefined;
  for (const component of ["web", "api"]) {
    signal.throwIfAborted();
    const entry =
      component === "web" ? "apps/web/server.js" : "apps/api/dist/main.js";
    const child = spawn(process.execPath, [entry], {
      cwd: path.join(destination, component),
      env: {
        SystemRoot: process.env.SystemRoot,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        NODE_ENV: "production",
        HOSTNAME: loopback,
        PORT: String(ports[component]),
        POVOD_INTERNAL_API_ORIGIN: "http://" + loopback + ":" + ports.api,
        PUBLIC_INVITATION_BASE_DOMAIN: "invite.localhost",
        ...(component === "api" && databaseUrl
          ? { DATABASE_URL: databaseUrl }
          : {}),
      },
      windowsHide: true,
      stdio: "ignore",
    });
    child.once("error", () => {});
    children.push(child);
    await awaitReady(
      ports[component],
      component === "web" ? "/" : "/health",
      mainHost,
      child,
      signal,
    );
  }
  return ports;
}

function gate({ key, cert, authorization, current, database }) {
  return createServer({ key, cert }, (incoming, outgoing) => {
    const rawHost = incoming.headers.host ?? "";
    const host = rawHost.replace(/:\d+$/, "");
    const route = incoming.url ?? "";
    outgoing.setHeader("Cache-Control", "no-store");
    if (
      !allowedHosts.has(host) ||
      !route.startsWith("/") ||
      route.startsWith("//")
    ) {
      outgoing.writeHead(400).end();
      return;
    }
    const supplied = Buffer.from(incoming.headers.authorization ?? "");
    if (
      supplied.length !== authorization.length ||
      !timingSafeEqual(supplied, authorization)
    ) {
      outgoing
        .writeHead(401, { "WWW-Authenticate": 'Basic realm="Local stage"' })
        .end();
      return;
    }
    if (incoming.method !== "GET") {
      outgoing.writeHead(405, { Allow: "GET" }).end();
      return;
    }
    const api =
      route === "/api/health" ||
      (database && host !== guestHost && route === catalogRoute);
    if (!api && route.startsWith("/api/")) {
      outgoing.writeHead(404).end();
      return;
    }
    const upstream = httpRequest(
      {
        host: loopback,
        port: current()[api ? "api" : "web"],
        path: route === "/api/health" ? "/health" : route,
        headers: {
          host,
          "x-forwarded-host": host,
          "x-forwarded-proto": "https",
        },
        agent: false,
        signal: AbortSignal.timeout(5000),
      },
      (response) => {
        const contentType = response.headers["content-type"];
        if (contentType) outgoing.setHeader("Content-Type", contentType);
        outgoing.writeHead(response.statusCode);
        response.once("error", () => outgoing.destroy());
        response.pipe(outgoing);
      },
    );
    upstream.once("error", () => {
      if (!outgoing.headersSent) outgoing.writeHead(502).end();
      else outgoing.destroy();
    });
    outgoing.once("close", () => upstream.destroy());
    upstream.end();
  });
}

async function stageChecks(port, cert, authorization, database) {
  const send = (host, route, authenticated) =>
    request(httpsRequest, {
      host: loopback,
      servername: host === guestHost ? guestHost : mainHost,
      port,
      ca: cert,
      path: route,
      headers: {
        host,
        ...(authenticated ? { authorization: authorization.toString() } : {}),
      },
    });
  const home = await send(mainHost, "/", true);
  assert.equal(home.status, 200);
  const css = home.body.match(/href="(\/_next\/[^"]+\.css[^"]*)"/)?.[1];
  assert.ok(css, "Web stylesheet not found");
  const routes = [
    [mainHost, "/"],
    [mainHost, css],
    [mainHost, "/api/health"],
    [guestHost, "/"],
  ];
  for (const [host, route] of routes)
    assert.equal((await send(host, route, false)).status, 401);
  assert.equal((await send(mainHost, css, true)).status, 200);
  const health = await send(mainHost, "/api/health", true);
  assert.equal(health.status, 200);
  assert.deepEqual(JSON.parse(health.body), { status: "ok" });
  const guest = await send(guestHost, "/account", true);
  assert.equal(
    guest.status,
    404,
    "Guest host must not serve the platform account route",
  );
  assert.equal((await send("outside.example", "/", true)).status, 400);
  if (database) {
    assert.equal((await send(mainHost, catalogRoute, false)).status, 401);
    assert.equal((await send(guestHost, catalogRoute, true)).status, 404);
    const catalog = await send(mainHost, catalogRoute, true);
    assert.equal(catalog.status, 200);
    const body = JSON.parse(catalog.body);
    assert.ok(Array.isArray(body.categories) && body.categories.length > 0);
    assert.ok(Array.isArray(body.items) && body.items.length > 0);
  } else {
    assert.equal((await send(mainHost, catalogRoute, true)).status, 404);
  }
  return {
    web: 200,
    staticAsset: 200,
    health: 200,
    guestAccount: 404,
    anonymous: 401,
    unknownHost: 400,
    catalog: database ? 200 : 404,
  };
}

async function stopChild(child) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null)
    return;
  await new Promise((resolve) => {
    child.once("exit", resolve);
    child.kill("SIGKILL");
  });
}

function waitForShutdown(signal) {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    signal.addEventListener("abort", () => resolve(), { once: true });
  });
}

async function main(signal) {
  const args = process.argv.slice(2);
  const database = args[0] === "--database";
  if (database) args.shift();
  const serve = args[0] === "--serve";
  const [
    candidateDir,
    candidateSha,
    candidateDigest,
    priorDir,
    priorSha,
    priorDigest,
    ...extra
  ] = serve ? args.slice(1) : args;
  const expectedArgs = serve ? 4 : 6;
  if (
    args.length !== expectedArgs ||
    !candidateDigest ||
    extra.length ||
    (!serve && (!priorDigest || candidateSha === priorSha))
  )
    throw new Error(
      "Usage: node scripts/artifact/local-stage.mjs [--database] <candidate-dir> <candidate-sha> <candidate-manifest-sha256> <prior-dir> <prior-sha> <prior-manifest-sha256> | [--database] --serve <dir> <sha> <manifest-sha256>",
    );
  const kits = [[candidateDir, candidateSha, candidateDigest]];
  if (!serve) kits.push([priorDir, priorSha, priorDigest]);
  for (const [directory, sha, digest] of kits) {
    signal.throwIfAborted();
    const { target } = await verifyBundle(directory, sha, digest, {
      allowPreview: true,
    });
    if (
      target.platform !== process.platform ||
      target.arch !== process.arch ||
      target.node !== process.versions.node
    )
      throw new Error("Kit runtime differs from this host");
  }
  signal.throwIfAborted();
  const tempRoot = path.resolve(os.tmpdir());
  const temporary = path.resolve(
    await mkdtemp(path.join(tempRoot, "povod-local-stage-")),
  );
  const children = [];
  const databases = database ? [] : undefined;
  let gateway;
  try {
    const keyFile = path.join(temporary, "key.pem");
    const certFile = path.join(temporary, "cert.pem");
    const openssl =
      process.platform === "win32"
        ? "C:/Program Files/Git/usr/bin/openssl.exe"
        : "openssl";
    await exec(
      openssl,
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-days",
        "1",
        "-keyout",
        keyFile,
        "-out",
        certFile,
        "-subj",
        "/CN=" + mainHost,
        "-addext",
        "subjectAltName=DNS:" +
          mainHost +
          ",DNS:" +
          guestHost +
          ",DNS:localhost,IP:" +
          loopback,
      ],
      { windowsHide: true, signal },
    );
    const [key, cert] = await Promise.all([
      readFile(keyFile),
      readFile(certFile),
    ]);
    const configuredUser = serve ? process.env.LOCAL_STAGE_USERNAME : undefined;
    const configuredPassword = serve
      ? process.env.LOCAL_STAGE_PASSWORD
      : undefined;
    if (
      (configuredUser !== undefined || configuredPassword !== undefined) &&
      (!/^[a-zA-Z0-9_-]+$/.test(configuredUser ?? "") ||
        !/^[\x21-\x7e]{24,128}$/.test(configuredPassword ?? ""))
    ) {
      throw new Error(
        "Set both LOCAL_STAGE_USERNAME and a valid LOCAL_STAGE_PASSWORD",
      );
    }
    const username = configuredUser ?? "demo";
    const password = configuredPassword ?? randomBytes(24).toString("hex");
    const authorization = Buffer.from(
      "Basic " + Buffer.from(`${username}:${password}`).toString("base64"),
    );
    let active = await prepare(
      candidateDir,
      path.join(temporary, "candidate"),
      children,
      signal,
      databases,
    );
    gateway = gate({
      key,
      cert,
      authorization,
      current: () => active,
      database,
    });
    const port = await listen(gateway);
    console.log(
      JSON.stringify({
        role: "candidate",
        sha: candidateSha,
        checks: await stageChecks(port, cert, authorization, database),
      }),
    );
    signal.throwIfAborted();
    if (serve) {
      console.log(
        JSON.stringify({
          url: `https://${loopback}:${port}/`,
          username,
          ...(configuredPassword === undefined ? { password } : {}),
          certificate: certFile,
        }),
      );
      await waitForShutdown(signal);
      return;
    }
    active = await prepare(
      priorDir,
      path.join(temporary, "prior"),
      children,
      signal,
      databases,
    );
    console.log(
      JSON.stringify({
        role: "prior",
        sha: priorSha,
        checks: await stageChecks(port, cert, authorization, database),
      }),
    );
  } finally {
    if (gateway?.listening) await close(gateway);
    await Promise.all(children.map(stopChild));
    const databaseCleanup = await Promise.allSettled(
      (databases ?? []).map((dispose) => dispose()),
    );
    if (
      path.dirname(temporary) !== tempRoot ||
      !path.basename(temporary).startsWith("povod-local-stage-")
    )
      throw new Error("Unexpected temporary path");
    await rm(temporary, { recursive: true, force: true, maxRetries: 3 });
    if (databaseCleanup.some(({ status }) => status === "rejected"))
      throw new Error("Could not clean up a disposable stage database");
  }
}

const shutdown = new AbortController();
const stop = () => shutdown.abort();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
try {
  await main(shutdown.signal);
} catch (error) {
  console.error(error.message);
  process.exitCode =
    shutdown.signal.aborted && error.name === "AbortError" ? 130 : 1;
} finally {
  process.removeListener("SIGINT", stop);
  process.removeListener("SIGTERM", stop);
}
