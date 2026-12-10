import { expect, it, vi } from "vitest";
import { loadEnv } from "@domi-ops/config";
const guard = vi.hoisted(() => ({ start: vi.fn(async () => {}), assertSafe: vi.fn(() => { throw new Error("Private control endpoint or deleted record detail"); }), close: vi.fn() }));
vi.mock("@domi-ops/db", async importOriginal => ({ ...await importOriginal<typeof import("@domi-ops/db")>(), createRestoreGuard: () => guard }));
import { createApplication } from "./app.js";

it("blocks health, authentication, MCP, public shares and regular API routes before their handlers", async () => {
  const env = loadEnv({ NODE_ENV: "test", DATABASE_URL: "postgres://fixture:fixture@127.0.0.1:9/fixture", SESSION_SECRET: "synthetic-restore-guard-session-secret", ENCRYPTION_KEY: "00".repeat(32), MODULES_ENABLED: "core", PUBLIC_APP_URL: "https://app.example.test", API_URL: "http://127.0.0.1:9" });
  const app = createApplication(env);
  for (const path of ["/api/healthz", "/auth/session", "/api/mcp", "/api/core/drive/public/synthetic", "/api/modules"]) {
    const response = await app.request(path);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "restore_safety_unavailable" });
  }
  expect(guard.assertSafe).toHaveBeenCalledTimes(5);
  expect(guard.start).toHaveBeenCalledTimes(1);
});
