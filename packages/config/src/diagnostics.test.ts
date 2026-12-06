import { describe, expect, it } from "vitest";
import { diagnosticRoute, scrubDiagnosticBreadcrumb, scrubDiagnosticEvent } from "./diagnostics.js";
describe("diagnostic privacy boundary", () => {
  it("preserves the captured route when navigation advances before delivery", () => {
    expect(scrubDiagnosticEvent({ tags: { route: "/health/private-record?token=private" } }, undefined,
      { service: "web.browser", route: "/calendar" })).toMatchObject({ tags: { route: "/health" } });
  });

  it("keeps encoded dynamic chunk URLs fetchable without permitting encoded traversal", () => {
    const origin = "https://app.example.test";
    const file = `${origin}/_next/static/chunks/app/school/class/%5Bid%5D/page-123.js`;
    const capture = (filename: string) => scrubDiagnosticEvent({ exception: { values: [{ stacktrace: { frames: [{ filename }] } }] } },
      undefined, { service: "web.browser", assetOrigin: origin });
    expect(capture(`${file}?token=private`)).toMatchObject({ exception: { values: [{ stacktrace: { frames: [{ filename: file, abs_path: file }] } }] } });
    expect(JSON.stringify(capture(`${origin}/_next/static/chunks/%252e%252e/private.js`))).not.toContain(origin);
    expect(JSON.stringify(capture(`${origin}/_next/static/chunks/%00private.js`))).not.toContain(origin);
  });
  it("removes content, tokens, identifiers and SQL parameters while preserving useful code locations", () => {
    const secret = "PRIVATE_MEDICAL_AND_OAUTH_SENTINEL";
    const original = {
      event_id: "abc123", level: "error", environment: "production", message: secret,
      logentry: { message: secret, params: [secret] }, extra: { query: secret },
      user: { id: secret, email: secret, ip_address: secret }, tags: { householdId: secret, jobName: "health.med.reminder.household" },
      request: { method: "POST", url: `https://app.test/join?token=${secret}`, headers: { cookie: secret }, data: secret },
      contexts: { trace: { data: secret } }, breadcrumbs: [{ message: secret }], transaction: secret,
      exception: { values: [{ type: "DatabaseError", value: secret, stacktrace: { frames: [{ filename: `https://app.test/static/app.js?token=${secret}`, function: "saveReport", lineno: 21, colno: 4, in_app: true, vars: { input: secret } }] } }] },
    };
    const result = scrubDiagnosticEvent(original);
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result.exception.values[0].stacktrace.frames[0]).toEqual({ filename: "app.js", abs_path: "app.js", function: "saveReport", lineno: 21, colno: 4, in_app: true });
    expect(result.request).toEqual({ method: "POST" });
    expect(original.message).toBe(secret);
  });
  it("never forwards arbitrary console text", () => {
    expect(scrubDiagnosticEvent({ message: "private title", extra: { arguments: ["password"] } })).toEqual({ user: { ip_address: "0.0.0.0" }, message: "Domi Ops error; details omitted for privacy" });
  });

  it("distinguishes socket, fetch and database failures without exposing their messages", () => {
    for (const code of ["ECONNRESET", "ETIMEDOUT", "23505", "42501"]) {
      const secret = "PRIVATE_SQL_PARAMETERS_AND_MEDICATION";
      const error = new Error(secret, { cause: Object.assign(new Error(secret), { code }) });
      const result = scrubDiagnosticEvent({ exception: { values: [{ type: "Error", value: secret }] } },
        { originalException: error }, { service: "api" });
      expect(result).toMatchObject({ tags: { service: "api", "error.code": code }, fingerprint: ["{{ default }}", "api", code] });
      expect(JSON.stringify(result)).not.toContain(secret);
    }
    expect(scrubDiagnosticEvent({ exception: { values: [{ type: "TypeError", value: "Failed to fetch" }] } }))
      .toMatchObject({ tags: { "error.code": "FETCH_FAILED" }, exception: { values: [{ value: "Network fetch failed (FETCH_FAILED)" }] } });
  });

  it("prefers a transport cause code over a generic fetch wrapper", () => {
    const error = new TypeError("fetch failed", { cause: Object.assign(new Error("private host"), { code: "ECONNREFUSED" }) });
    expect(scrubDiagnosticEvent({}, { originalException: error }))
      .toMatchObject({ tags: { "error.code": "ECONNREFUSED" }, user: { ip_address: "0.0.0.0" } });
  });

  it("keeps matching browser code URLs and debug IDs so source maps remain discoverable", () => {
    const secret = "PRIVATE_QUERY_TOKEN";
    const file = "https://app.example.test/_next/static/chunks/diagnostic-probe.js";
    const debugId = "995b79ce-3370-4057-ab03-9840a78999d2";
    const result = scrubDiagnosticEvent({
      release: "domi-ops@0123456789abcdef",
      exception: { values: [{ type: "TypeError", value: secret, mechanism: { handled: false, data: secret }, stacktrace: {
        frames: [{ filename: `${file}?token=${secret}`, function: "navigationFetch", lineno: 12, colno: 4, vars: { secret }, context_line: secret }],
      } }] },
      debug_meta: { images: [{ type: "sourcemap", debug_id: debugId, code_file: `${file}?token=${secret}`, private: secret }] },
      tags: { route: `/health/${secret}?token=${secret}`, operation: "browser.boundary", householdId: secret },
    }, undefined, { service: "web.browser", assetOrigin: "https://app.example.test" });
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result).toMatchObject({
      release: "domi-ops@0123456789abcdef", tags: { route: "/health", service: "web.browser", operation: "browser.boundary" },
      exception: { values: [{ mechanism: { handled: false }, stacktrace: { frames: [{ filename: file, abs_path: file, lineno: 12, colno: 4 }] } }] },
      debug_meta: { images: [{ code_file: file, debug_id: debugId, type: "sourcemap" }] },
    });
  });

  it("preserves project-relative server code paths while removing host filesystem names", () => {
    const result = scrubDiagnosticEvent({ exception: { values: [{ stacktrace: { frames: [
      { filename: "file:///home/PRIVATE_USER/domi-ops/apps/api/src/routes/calendar.ts", lineno: 42 },
      { filename: "C:\\Users\\PRIVATE_USER\\domi-ops\\packages\\db\\src\\client.ts", lineno: 19 },
    ] } }] } });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_USER");
    expect(result).toMatchObject({ exception: { values: [{ stacktrace: { frames: [
      { filename: "app:///apps/api/src/routes/calendar.ts", lineno: 42 },
      { filename: "app:///packages/db/src/client.ts", lineno: 19 },
    ] } }] } });
  });

  it("retains HTTP status and module breadcrumbs, dropping body, identifiers, DOM and console data", () => {
    const secret = "PRIVATE_HEALTH_AND_OAUTH";
    const result = scrubDiagnosticEvent({
      tags: { route: `/api/health/medications/${secret}`, "http.method": "POST", "http.status_code": "500", operation: "http.request" },
      breadcrumbs: [
        { category: "fetch", message: secret, timestamp: 123, data: { method: "GET", url: `/api/health/${secret}?q=${secret}`, status_code: 502, body: secret } },
        { category: "navigation", data: { from: `/health/${secret}`, to: `/calendar?event=${secret}` } },
        { category: "ui.click", message: secret }, { category: "console", data: { arguments: [secret] } },
      ],
    });
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result).toMatchObject({ tags: { route: "/api/health", "http.status_code": "500" }, request: { method: "POST" }, breadcrumbs: [
      { category: "http", timestamp: 123, data: { method: "GET", route: "/api/health", status_code: 502 } },
      { category: "navigation", data: { from: "/health", to: "/calendar" } },
    ] });
    expect(scrubDiagnosticBreadcrumb({ category: "ui.click", message: secret })).toBeNull();
    expect(diagnosticRoute(`/auth/callback/google?code=${secret}`)).toBe("/auth");
  });
});
