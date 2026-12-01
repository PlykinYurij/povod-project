import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";

const target = new URL("../.env", import.meta.url);
const database = new URL("../infra/local/.env.local", import.meta.url);

try {
  const config = parseEnv(await readFile(database, "utf8"));
  const databaseKeys = [
    "LOCAL_PG_PORT",
    "LOCAL_DEV_PASSWORD",
    "LOCAL_TEST_PASSWORD",
  ];
  if (
    !/^\d{1,5}$/.test(config.LOCAL_PG_PORT ?? "") ||
    databaseKeys
      .slice(1)
      .some((key) => !/^[a-f0-9]{48}$/.test(config[key] ?? ""))
  ) {
    throw new Error("Invalid local PostgreSQL configuration");
  }
  const values = {
    LOCAL_DB_HOST: "127.0.0.1",
    LOCAL_DEV_DB_USER: "povod_dev",
    LOCAL_TEST_DB_USER: "povod_test",
    ...Object.fromEntries(databaseKeys.map((key) => [key, config[key]])),
    LOCAL_APP_EMAIL: "owner-local@example.invalid",
    LOCAL_APP_PASSWORD: `Povod1!${randomBytes(16).toString("hex")}`,
    LOCAL_STAGE_USERNAME: "demo",
    LOCAL_STAGE_PASSWORD: randomBytes(24).toString("hex"),
  };
  await writeFile(
    target,
    Object.entries(values)
      .map(([key, value]) => `${key}=${value}\n`)
      .join(""),
    {
      flag: "wx",
      mode: 0o600,
    },
  );
  console.log("Created root .env for local access.");
} catch (error) {
  if (error.code === "EEXIST") {
    console.log("Root .env already exists and was left unchanged.");
  } else {
    console.error(
      "Could not create root .env. Check local PostgreSQL configuration.",
    );
    process.exitCode = 1;
  }
}
