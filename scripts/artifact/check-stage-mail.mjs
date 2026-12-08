import { randomBytes, randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import { localDatabaseUrl } from "../local-database-url.mjs";
import { verifyDatabaseTarget } from "../database-safety.mjs";
import { startStageMailSink } from "./local-stage-mail.mjs";

const database = localDatabaseUrl("test");
await verifyDatabaseTarget(database, "test", "povod_test");
const sink = await startStageMailSink();
const origin = "https://app.invite.localhost";
Object.assign(process.env, {
  NODE_ENV: "production",
  DATABASE_URL: database,
  WEB_ORIGIN: origin,
  POVOD_STAGE_MAIL_ENDPOINT: sink.endpoint,
  POVOD_STAGE_MAIL_TOKEN: sink.token,
});
for (const name of [
  "CSRF_SECRET",
  "REGISTRATION_CODE_SECRET",
  "RESET_CODE_SECRET",
]) {
  process.env[name] = randomBytes(32).toString("hex");
}

let app;
try {
  const { createApplication } =
    await import("../../apps/api/dist/create-application.js");
  app = await createApplication();
  await app.listen(0, "127.0.0.1");
  const endpoint = `http://127.0.0.1:${app.getHttpServer().address().port}/api/v1/auth/`;
  const email = `stage-${randomUUID()}@example.invalid`;
  const password = `Local1!${randomBytes(16).toString("hex")}`;
  const newPassword = `Local2!${randomBytes(16).toString("hex")}`;
  const cookies = new Map();
  let token;

  async function request(path, status, body) {
    const headers = { origin, cookie: [...cookies.values()].join("; ") };
    if (body) {
      headers["content-type"] = "application/json";
      headers["x-csrf-token"] = token;
    }
    const response = await new Promise((resolve, reject) => {
      const call = httpRequest(
        endpoint + path,
        {
          agent: false,
          headers,
          method: body ? "POST" : "GET",
          signal: AbortSignal.timeout(10_000),
        },
        resolve,
      );
      call.on("error", reject);
      call.end(body ? JSON.stringify(body) : undefined);
    });
    for (const header of response.headers["set-cookie"] ?? []) {
      const cookie = header.split(";", 1)[0];
      cookies.set(cookie.split("=", 1)[0], cookie);
    }
    if (response.statusCode !== status) {
      response.destroy();
      throw new Error(
        `${path}: expected ${status}, got ${response.statusCode}`,
      );
    }
    const chunks = [];
    for await (const chunk of response) chunks.push(chunk);
    return status === 204
      ? undefined
      : JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }

  token = (await request("csrf", 200)).csrfToken;
  const { registrationId } = await request("register", 202, {
    email,
    password,
    userName: "Local stage mail check",
  });
  const registration = sink.findLatest({ purpose: "registration", to: email });
  if (!registration) throw new Error("Missing test registration message");
  await request("register/confirm", 201, {
    registrationId,
    code: registration.code,
  });

  cookies.clear();
  token = (await request("csrf", 200)).csrfToken;
  await request("password-reset/request", 202, { email });
  const reset = sink.findLatest({ purpose: "password-reset", to: email });
  if (!reset) throw new Error("Missing test password-reset message");
  await request("password-reset/confirm", 204, {
    email,
    code: reset.code,
    newPassword,
  });
  token = (await request("csrf", 200)).csrfToken;
  await request("login", 200, { email, password: newPassword });
  console.log(
    "Registration, password reset and login passed against the built local API",
  );
} finally {
  try {
    await app?.close();
  } finally {
    await sink.close();
  }
}
