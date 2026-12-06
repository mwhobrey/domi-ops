import * as Sentry from "@sentry/nextjs";
import { DIAGNOSTIC_DATA_COLLECTION, scrubDiagnosticBreadcrumb, scrubDiagnosticEvent } from "@domi-ops/config/diagnostics";

/** WHO-292 — Edge runtime (middleware / edge routes). Same optional DSN as server. */
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    release: process.env.SENTRY_RELEASE,
    maxBreadcrumbs: 15, tracesSampleRate: 0,
    beforeBreadcrumb: scrubDiagnosticBreadcrumb,
    dataCollection: DIAGNOSTIC_DATA_COLLECTION,
    ignoreSpans: [/.*/],
    tracePropagationTargets: [],
    beforeSendLog: () => null, beforeSendMetric: () => null,
    beforeSend: (event, hint) => { hint.attachments = []; return scrubDiagnosticEvent(event, hint, { service: "web.edge", assetOrigin: process.env.PUBLIC_APP_URL }); },
  });
}
