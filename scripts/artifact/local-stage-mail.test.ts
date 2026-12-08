import { randomUUID } from "node:crypto";
import { afterEach, expect, test } from "vitest";
import { startStageMailSink } from "./local-stage-mail.mjs";

type Sink = Awaited<ReturnType<typeof startStageMailSink>>;
let sink: Sink | undefined;

afterEach(async () => {
  await sink?.close();
  sink = undefined;
});

function message() {
  return {
    purpose: "registration",
    id: randomUUID(),
    to: "guest@example.invalid",
    code: "012345",
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  };
}

function send(sink: Sink, body: object, token = sink.token) {
  return fetch(sink.endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

test("accepts synthetic mail and exposes it only to the in-process verifier", async () => {
  sink = await startStageMailSink();
  const mail = message();
  expect(new URL(sink.endpoint).hostname).toBe("127.0.0.1");
  expect((await send(sink, mail)).status).toBe(204);
  expect(sink.findLatest(mail)).toEqual(mail);
  expect(
    (
      await fetch(sink.endpoint, {
        headers: { authorization: `Bearer ${sink.token}` },
      })
    ).status,
  ).toBe(404);
  await Promise.all([sink.close(), sink.close()]);
  expect(sink.findLatest(mail)).toBeUndefined();
});

test("rejects foreign recipients, expired or malformed mail, bad credentials and oversized requests", async () => {
  sink = await startStageMailSink();
  const mail = message();
  for (const invalid of [
    { ...mail, to: "guest@other.invalid" },
    { ...mail, code: "abc" },
    { ...mail, id: "invalid" },
    { ...mail, expiresAt: new Date(0).toISOString() },
    { ...mail, purpose: "unknown" },
  ]) {
    expect((await send(sink, invalid)).status).toBe(422);
  }
  expect((await send(sink, mail, "wrong")).status).toBe(401);
  expect((await send(sink, { ...mail, code: "a".repeat(2200) })).status).toBe(
    413,
  );
  expect(sink.findLatest(mail)).toBeUndefined();
});

test("evicts old deliveries when the bounded store fills", async () => {
  sink = await startStageMailSink();
  const old = message();
  expect((await send(sink, old)).status).toBe(204);
  let latest;
  for (let index = 0; index < 64; index++) {
    latest = { ...message(), to: `guest${index}@example.invalid` };
    expect((await send(sink, latest)).status).toBe(204);
  }
  expect(sink.findLatest(old)).toBeUndefined();
  expect(sink.findLatest(latest!)).toEqual(latest);
});
