import { expect, it } from "vitest";
import { loadEnv, type Env } from "@domi-ops/config";
import { createApplication } from "./app.js";

it("reports goals explicitly with the other module flags", async () => {
  const base = loadEnv({
    NODE_ENV: "test", DATABASE_URL: "postgres://fixture:fixture@127.0.0.1:9/fixture",
    SESSION_SECRET: "synthetic-modules-session-secret-for-tests", ENCRYPTION_KEY: "00".repeat(32),
    MODULES_ENABLED: "core", PUBLIC_APP_URL: "https://app.example.test", API_URL: "http://127.0.0.1:9",
  });
  for (const enabled of [false, true]) {
    const env = { ...base, MODULES_ENABLED: enabled ? ["core", "goals"] : ["core"] } as Env;
    const response = await createApplication(env).request("/api/modules");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ core: true, goals: enabled, calendarSync: false });
  }
});
