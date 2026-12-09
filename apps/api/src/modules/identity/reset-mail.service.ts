import { Injectable } from "@nestjs/common";
import { mkdir, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { isAbsolute, join } from "node:path";
import { ApiError } from "../../http/api-error";

export interface ResetMessage {
  purpose?: "registration" | "password-reset";
  id: string;
  to: string;
  code: string;
  expiresAt: string;
}

function unavailable() {
  return new ApiError(
    503,
    "SERVICE_UNAVAILABLE",
    "Восстановление временно недоступно",
  );
}

/** Synthetic mail delivery for development and explicitly configured local stage. */
@Injectable()
export class ResetMailService {
  private stageTarget() {
    const endpoint = process.env.POVOD_STAGE_MAIL_ENDPOINT;
    const token = process.env.POVOD_STAGE_MAIL_TOKEN;
    if (endpoint === undefined && token === undefined) return null;
    const url = endpoint ? URL.parse(endpoint) : null;
    if (
      url?.protocol !== "http:" ||
      url.hostname !== "127.0.0.1" ||
      !url.port ||
      endpoint !== `http://127.0.0.1:${url.port}/mail` ||
      !token ||
      !/^[\w-]{32,128}$/.test(token)
    )
      throw unavailable();
    return { url, token };
  }

  private directory(): string {
    const path = process.env.LOCAL_MAIL_DIR;
    if (process.env.NODE_ENV === "production" || !path || !isAbsolute(path))
      throw unavailable();
    return path;
  }
  async ready(): Promise<void> {
    if (this.stageTarget()) return;
    await mkdir(this.directory(), { recursive: true, mode: 0o700 });
  }
  async send(message: ResetMessage): Promise<void> {
    const target = this.stageTarget();
    if (target) {
      if (!/^[^@\s]+@example\.invalid$/i.test(message.to)) return;
      try {
        const status = await new Promise<number | undefined>(
          (resolve, reject) => {
            const delivery = request(
              target.url,
              {
                agent: false,
                method: "POST",
                signal: AbortSignal.timeout(3_000),
                headers: {
                  authorization: `Bearer ${target.token}`,
                  "content-type": "application/json",
                },
              },
              (response) => {
                response.destroy();
                resolve(response.statusCode);
              },
            );
            delivery.on("error", reject);
            delivery.end(JSON.stringify(message));
          },
        );
        if (status === 204) return;
      } catch {
        throw unavailable();
      }
      throw unavailable();
    }
    // Random server UUID, never an email/filename from the request.
    await writeFile(
      join(this.directory(), `${message.id}.json`),
      JSON.stringify({
        purpose: "password-reset",
        ...message,
        subject:
          message.purpose === "registration"
            ? "Подтверждение регистрации «Повод»"
            : "Код восстановления пароля «Повод»",
        text: `Код: ${message.code}. Действует до ${message.expiresAt}. Если вы не запрашивали код, проигнорируйте письмо.`,
      }),
      { encoding: "utf8", flag: "wx", mode: 0o600 },
    );
  }
}
