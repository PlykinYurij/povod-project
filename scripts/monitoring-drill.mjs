import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { probe } from "./monitoring-probe.mjs";

const requestId = randomUUID();
const privateMarker = "synthetic-private-field";
let catalogAvailable = true;
const server = createServer((request, response) => {
  const catalog = request.url === "/api/v1/templates";
  const failure = catalog && !catalogAvailable;
  response.writeHead(failure ? 503 : 200, {
    "Content-Type": "application/json",
  });
  response.end(
    JSON.stringify(
      failure
        ? {
            error: { requestId, message: privateMarker },
            contact: privateMarker,
          }
        : catalog
          ? { items: [], categories: [] }
          : { status: "ok" },
    ),
  );
});

function start() {
  return new Promise((done, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", done);
  });
}

function stop() {
  return new Promise((done, reject) => {
    server.close((error) => (error ? reject(error) : done()));
  });
}

function check(result, name) {
  return result.checks.find((entry) => entry.name === name);
}

try {
  await start();
  const port = server.address().port;
  const baseline = await probe({ port, minimumFreePercent: 0 });
  assert.equal(baseline.ok, true);

  catalogAvailable = false;
  const catalogFailure = await probe({ port, minimumFreePercent: 0 });
  assert.equal(catalogFailure.ok, false);
  assert.equal(check(catalogFailure, "api-liveness").state, "ok");
  assert.equal(check(catalogFailure, "catalog-db-read").httpStatus, 503);
  assert.equal(check(catalogFailure, "catalog-db-read").requestId, requestId);
  assert.ok(!JSON.stringify(catalogFailure).includes(privateMarker));

  catalogAvailable = true;
  const recovered = await probe({ port, minimumFreePercent: 0 });
  assert.equal(recovered.ok, true);

  const diskPressure = await probe({ port, minimumFreePercent: 100 });
  assert.equal(check(diskPressure, "filesystem").state, "alert");
  assert.equal(check(diskPressure, "catalog-db-read").state, "ok");
  assert.ok(Number.isFinite(check(diskPressure, "filesystem").freePercent));

  await stop();
  const unreachable = await probe({ port, minimumFreePercent: 0 });
  assert.equal(check(unreachable, "api-liveness").reason, "transport");
  assert.equal(check(unreachable, "catalog-db-read").reason, "transport");

  console.log(
    JSON.stringify({
      baseline,
      catalogFailure,
      recovered,
      diskPressure,
      unreachable,
    }),
  );
} finally {
  if (server.listening) await stop();
}
