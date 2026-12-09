import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const host = "127.0.0.1";
const maxBodyBytes = 2048;
const maxMessages = 64;
const recipient = /^[a-z\d][a-z\d._+-]{0,62}@example\.invalid$/i;
const messageId = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const purposes = new Set(["registration", "password-reset"]);

function readMessage(body, now) {
  const value = JSON.parse(body);
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const { purpose = "password-reset", id, to, code, expiresAt } = value;
  if (
    !purposes.has(purpose) ||
    typeof id !== "string" ||
    !messageId.test(id) ||
    typeof to !== "string" ||
    !recipient.test(to) ||
    typeof code !== "string" ||
    !/^\d{6}$/.test(code) ||
    typeof expiresAt !== "string"
  )
    return;
  const deadline = Date.parse(expiresAt);
  if (
    !Number.isFinite(deadline) ||
    deadline <= now ||
    new Date(deadline).toISOString() !== expiresAt
  )
    return;
  return { purpose, id, to: to.toLowerCase(), code, expiresAt, deadline };
}

export async function startStageMailSink() {
  const token = randomBytes(32).toString("hex");
  const expected = Buffer.from(`Bearer ${token}`);
  const messages = new Map();
  function prune(now) {
    for (const [id, message] of messages) {
      if (message.deadline <= now) messages.delete(id);
    }
  }

  const server = createServer(
    { headersTimeout: 5000, requestTimeout: 5000 },
    (request, response) => {
      response.setHeader("Cache-Control", "no-store");
      if (request.method !== "POST" || request.url !== "/mail") {
        response.writeHead(404).end();
        return;
      }
      const supplied = Buffer.from(request.headers.authorization ?? "");
      if (
        supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)
      ) {
        response.writeHead(401).end();
        return;
      }
      if (
        request.headers["content-type"]?.split(";", 1)[0].trim() !==
        "application/json"
      ) {
        response.writeHead(415).end();
        return;
      }

      let bytes = 0;
      const chunks = [];
      request.setTimeout(5000, () => request.destroy());
      request.on("error", () => response.destroy());
      request.on("data", (chunk) => {
        bytes += chunk.length;
        if (bytes > maxBodyBytes) {
          chunks.length = 0;
          if (!response.writableEnded) {
            response.writeHead(413, { Connection: "close" }).end();
          }
          return;
        }
        chunks.push(chunk);
      });
      request.on("end", () => {
        if (response.writableEnded) return;
        let message;
        const now = Date.now();
        try {
          message = readMessage(Buffer.concat(chunks).toString("utf8"), now);
        } catch {
          // The payload and credential must never reach logs.
        }
        if (!message) {
          response.writeHead(422).end();
          return;
        }
        prune(now);
        messages.delete(message.id);
        messages.set(message.id, message);
        if (messages.size > maxMessages)
          messages.delete(messages.keys().next().value);
        response.writeHead(204).end();
      });
    },
  );

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  let closing;
  return {
    endpoint: `http://${host}:${server.address().port}/mail`,
    token,
    findLatest({ purpose, to }) {
      prune(Date.now());
      const latest = [...messages.values()].findLast(
        (message) =>
          message.purpose === purpose && message.to === to.toLowerCase(),
      );
      if (!latest) return undefined;
      const { id, code, expiresAt } = latest;
      return { id, code, expiresAt, purpose: latest.purpose, to: latest.to };
    },
    close() {
      if (closing) return closing;
      messages.clear();
      closing = new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      });
      return closing;
    },
  };
}
