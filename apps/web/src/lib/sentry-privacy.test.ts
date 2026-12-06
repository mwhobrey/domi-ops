import { afterEach, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";

type InitOptions = NonNullable<Parameters<typeof Sentry.init>[0]>;
type Transport = ReturnType<NonNullable<InitOptions["transport"]>>;
type Envelope = Parameters<Transport["send"]>[0];

const { envelopes } = vi.hoisted(() => ({ envelopes: [] as Envelope[] }));

vi.mock("@sentry/nextjs", async () => {
  const { createRequire } = await import("node:module");
  const sdk = createRequire(import.meta.url)("@sentry/nextjs") as typeof import("@sentry/nextjs");
  return {
    ...sdk,
    init: (options: Parameters<typeof sdk.init>[0]) => sdk.init({
      ...options,
      transport: () => ({
        send: async (envelope: Envelope) => { envelopes.push(envelope); return { statusCode: 200 }; },
        flush: async () => true,
      }),
    }),
  };
});

afterEach(async () => {
  await Sentry.close(2000);
  vi.unstubAllEnvs();
});

it("sends useful errors through Sentry v11 without private scope data or attachments", async () => {
  vi.stubEnv("SENTRY_DSN", "https://public@sentry.invalid/1");
  vi.stubEnv("SENTRY_RELEASE", "privacy-regression-test");
  vi.stubEnv("PUBLIC_APP_URL", "https://app.example.test");
  await import("../sentry.server.config");
  const secret = "PRIVATE_HEALTH_OAUTH_AND_QUEUE_SENTINEL";

  Sentry.withScope((scope) => {
    scope.setUser({ id: secret, email: `${secret}@example.test`, ip_address: "192.0.2.1" });
    scope.setExtra("queueArguments", { householdId: secret, medication: secret });
    scope.setContext("private", { cookie: secret, requestBody: secret });
    scope.addAttachment({ filename: "private.txt", data: secret });
    scope.setTags({ route: `/api/health/medications/${secret}`, operation: "http.request", "http.method": "GET", "http.status_code": "500" });
    Sentry.addBreadcrumb({ category: "fetch", data: { method: "GET", url: `/api/health/${secret}`, status_code: 502, body: secret } });
    Sentry.captureException(Object.assign(new Error(secret), { code: "ECONNRESET" }));
  });
  Sentry.startSpan({ name: secret }, () => {});
  Sentry.logger.info(secret);
  Sentry.metrics.count(secret);
  expect(await Sentry.flush(2000)).toBe(true);

  const serialized = JSON.stringify(envelopes);
  expect(serialized).not.toContain(secret);
  expect(serialized).not.toContain("192.0.2.1");
  expect(serialized).not.toContain('"attachment"');
  expect(serialized).toContain("Connection reset (ECONNRESET)");
  expect(serialized).toContain('"service":"web.server"');
  expect(serialized).toContain('"release":"privacy-regression-test"');
  expect(serialized).toContain('"route":"/api/health"');
  expect(serialized).toContain('"status_code":502');
  expect(serialized).toContain("sentry-privacy.test.ts");
  const itemTypes = envelopes.flatMap((envelope) => envelope[1].map(([header]) => header.type));
  expect(itemTypes.filter((type) => type === "event")).toHaveLength(1);
  // Release health and dropped-item counters can accompany the scrubbed error.
  expect(itemTypes.every((type) => ["event", "session", "client_report"].includes(type))).toBe(true);
});
