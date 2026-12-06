import * as Sentry from "@sentry/node";
import { dropNodeProcessWarnings, type Env } from "@domi-ops/config";
import { DIAGNOSTIC_DATA_COLLECTION, scrubDiagnosticBreadcrumb, scrubDiagnosticEvent } from "@domi-ops/config/diagnostics";

/**
 * WHO-253 — see apps/api/src/lib/sentry.ts for the full rationale; same pattern here. No-op if
 * SENTRY_DSN is unset.
 */
export function initSentry(env: Env): void {
  if (!env.SENTRY_DSN) return;
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    release: env.SENTRY_RELEASE,
    integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
    // Node process warnings are not errors (WHO-438); they stay in the logs.
    dataCollection: DIAGNOSTIC_DATA_COLLECTION,
    beforeSendLog: () => null,
    beforeSendMetric: () => null,
    maxBreadcrumbs: 15,
    beforeBreadcrumb: scrubDiagnosticBreadcrumb,
    tracesSampleRate: 0,
    ignoreSpans: [/.*/],
    tracePropagationTargets: [],
    attachStacktrace: true,
    beforeSend: (event, hint) => { hint.attachments = []; return dropNodeProcessWarnings(event) ? scrubDiagnosticEvent(event, hint, { service: "worker" }) : null; },
  });
}
