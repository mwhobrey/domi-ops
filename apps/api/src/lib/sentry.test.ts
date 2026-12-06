import { expect, it, vi } from "vitest";
import type { Env } from "@domi-ops/config";
const captured = vi.hoisted(() => ({ envelopes: [] as unknown[] }));
vi.mock("@sentry/node", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@sentry/node")>();
  return { ...actual, init: (options: Parameters<typeof actual.init>[0]) => actual.init({
    ...options, defaultIntegrations: false,
    transport: () => ({ send: async (envelope) => { captured.envelopes.push(envelope); return { statusCode: 200 }; }, flush: async () => true }),
  }) };
});

it("delivers a classified failure with release, service and sanitized request diagnostics", async () => {
  captured.envelopes.length = 0;
  const secret = "PRIVATE_PATIENT_QUERY_AND_TOKEN";
  initSentry({ SENTRY_DSN: "https://synthetic@example.test/1", NODE_ENV: "test", SENTRY_RELEASE: "domi-ops@0123456789abcdef" } as Env);
  try {
    const error = new Error(secret, { cause: Object.assign(new Error(secret), { code: "23505" }) });
    Sentry.captureException(error, { tags: {
      operation: "http.request", route: `/api/health/medications/${secret}`, "http.method": "POST", "http.status_code": "500",
    } });
    await Sentry.flush(2000);
    const serialized = JSON.stringify(captured.envelopes);
    expect(serialized).not.toContain(secret);
    expect(serialized).toContain("Database unique constraint violation (23505)");
    expect(serialized).toContain('"service":"api"');
    expect(serialized).toContain('"route":"/api/health"');
    expect(serialized).toContain('"release":"domi-ops@0123456789abcdef"');
    expect(serialized.match(/"type":"event"/g)).toHaveLength(1);
  } finally { await Sentry.close(2000); }
});
import * as Sentry from "@sentry/node";
import { initSentry } from "./sentry.js";

it("the configured SDK transport receives scrubbed events without private attachments", async () => {
  const secret = "PRIVATE_DIAGNOSTIC_TEST_MEDICATION_AND_TOKEN";
  initSentry({ SENTRY_DSN: "https://synthetic@example.test/1", NODE_ENV: "test" } as Env);
  try {
    Sentry.withScope((scope) => {
      scope.setUser({ id: secret, email: secret });
      scope.setExtra("sqlParameters", [secret]);
      scope.setContext("private", { token: secret });
      scope.addAttachment({ filename: "private.txt", data: secret });
      Sentry.captureException(new Error(secret));
    });
    await Sentry.flush(2000);
    expect(captured.envelopes.length).toBeGreaterThan(0);
    expect(JSON.stringify(captured.envelopes)).not.toContain(secret);
    expect(JSON.stringify(captured.envelopes)).toContain("Error details omitted for privacy");
  } finally { await Sentry.close(2000); }
});
