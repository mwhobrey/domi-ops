export { telemetryRoute, privateTelemetryFields } from "./telemetry-privacy.js";
import { telemetryRoute } from "./telemetry-privacy.js";

export const DIAGNOSTIC_DATA_COLLECTION = {
  userInfo: false, cookies: false, httpHeaders: { request: false, response: false },
  httpBodies: [], urlQueryParams: false, graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false }, databaseQueryData: false, queues: false,
  stackFrameVariables: false, frameContextLines: 0,
};

type DiagnosticContext = {
  service?: "api" | "worker" | "web.server" | "web.edge" | "web.browser";
  assetOrigin?: string;
  route?: string;
};
type RecordValue = Record<string, unknown>;
const METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const API_MODULES = new Set(["core", "health", "calendar", "school", "goals", "billing", "mcp", "mcp-auth", "weather", "dashboard", "notices", "push", "telemetry", "modules", "healthz"]);
const OPERATIONS = new Set(["http.request", "next.request", "browser.boundary", "browser.unhandled", "queue.job", "queue.scheduler", "console.error", "diagnostics.verify"]);
const ERROR_CODES: Record<string, string> = {
  ECONNRESET: "Connection reset", ECONNREFUSED: "Connection refused", ETIMEDOUT: "Connection timed out",
  EAI_AGAIN: "DNS lookup temporarily failed", ENOTFOUND: "Host lookup failed",
  ERR_STREAM_PREMATURE_CLOSE: "Stream closed prematurely", ERR_SOCKET_CLOSED: "Socket closed",
  ERR_HTTP_HEADERS_SENT: "HTTP headers already sent", ERR_MODULE_NOT_FOUND: "Module not found", MODULE_NOT_FOUND: "Module not found",
  "23505": "Database unique constraint violation", "23503": "Database foreign key violation",
  "23502": "Database required value missing", "42P01": "Database table missing", "42703": "Database column missing",
  "42501": "Database permission denied", "57014": "Database query cancelled", "53300": "Database connection limit reached",
  FETCH_FAILED: "Network fetch failed", REQUEST_ABORTED: "Request aborted",
};
const NETWORK_MESSAGES = new Set(["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource.", "fetch failed"]);
function record(value: unknown): RecordValue {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {};
}

/** Routes name a module, never a record, search term, invitation or OAuth callback. */
export function diagnosticRoute(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let path: string;
  try { path = new URL(value, "https://diagnostic.invalid").pathname; } catch { return null; }
  const parts = path.split("/");
  if (parts[1] === "api") return API_MODULES.has(parts[2] ?? "") ? `/api/${parts[2]}` : "/api";
  if (parts[1] === "auth" || parts[1] === "login") return `/${parts[1]}`;
  return telemetryRoute(path);
}

function errorCode(error: unknown, fallback: unknown): string | undefined {
  let current = error;
  let classification: string | undefined;
  for (let depth = 0; depth < 4 && current; depth++) {
    const item = record(current);
    if (typeof item.code === "string" && Object.hasOwn(ERROR_CODES, item.code)) return item.code;
    if (item.name === "AbortError") classification ??= "REQUEST_ABORTED";
    if (typeof item.message === "string" && NETWORK_MESSAGES.has(item.message)) classification ??= "FETCH_FAILED";
    current = item.cause;
  }
  if (classification) return classification;
  if (typeof fallback === "string" && NETWORK_MESSAGES.has(fallback)) return "FETCH_FAILED";
  if (fallback === "socket hang up") return "ECONNRESET";
  return undefined;
}

function codeLocation(value: unknown, assetOrigin?: string): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.split(/[?#]/, 1)[0]!.replaceAll("\\", "/");
  try {
    const url = new URL(clean);
    const decodedPath = decodeURIComponent(url.pathname);
    if (assetOrigin && url.origin === new URL(assetOrigin).origin &&
      /^\/_next\/static\/[\w./()[\]-]+\.(?:js|mjs)$/.test(decodedPath) && !decodedPath.includes("..")) {
      return `${url.origin}${url.pathname}`;
    }
  } catch { /* Relative code locations are handled below. */ }
  const project = /(?:^|\/)((?:apps|packages)\/[\w./()[\]-]+\.(?:[cm]?js|tsx?))$/.exec(clean);
  const dependency = /(?:^|\/)(node_modules\/[\w@./-]+\.[cm]?js)$/.exec(clean);
  const relative = project?.[1] ?? dependency?.[1];
  if (relative && !relative.split("/").includes("..")) return `app:///${relative}`;
  if (/^node:[\w/-]+$/.test(clean)) return clean;
  const base = clean.split("/").pop();
  return base && /^[\w.-]{1,160}\.(?:[cm]?js|tsx?)$/.test(base) ? base : undefined;
}

/** Only technical HTTP/navigation breadcrumbs survive; DOM text and console arguments do not. */
export function scrubDiagnosticBreadcrumb<T extends object>(breadcrumb: T): T | null {
  const source = breadcrumb as RecordValue;
  const data = record(source.data);
  const output: RecordValue = {};
  if (["fetch", "xhr", "http"].includes(String(source.category))) {
    output.category = "http";
    output.type = "http";
    const safe: RecordValue = {};
    if (typeof data.method === "string" && METHODS.has(data.method)) safe.method = data.method;
    const route = diagnosticRoute(data.url ?? data.route);
    if (route) safe.route = route;
    if (typeof data.status_code === "number" && Number.isInteger(data.status_code) &&
      (data.status_code === 0 || (data.status_code >= 100 && data.status_code <= 599))) safe.status_code = data.status_code;
    if (!Object.keys(safe).length) return null;
    output.data = safe;
  } else if (source.category === "navigation") {
    const from = diagnosticRoute(data.from), to = diagnosticRoute(data.to);
    if (!from && !to) return null;
    output.category = "navigation";
    output.type = "navigation";
    output.data = { ...(from ? { from } : {}), ...(to ? { to } : {}) };
  } else return null;
  if (typeof source.timestamp === "number" && Number.isFinite(source.timestamp)) output.timestamp = source.timestamp;
  return output as T;
}

/** Preserve code diagnostics without sending error text, SQL, medical content or credentials. */
export function scrubDiagnosticEvent<T extends object>(event: T, hint?: { originalException?: unknown }, context: DiagnosticContext = {}): T {
  const source = event as RecordValue;
  const output: RecordValue = {};
  // An absent user IP lets ingestion infer geography from the transport IP.
  // An explicit non-routable address prevents that without identifying a user.
  output.user = { ip_address: "0.0.0.0" };
  for (const key of ["event_id", "timestamp", "platform", "level", "environment", "release"]) {
    const value = source[key];
    if (typeof value === "number" || (typeof value === "string" && /^[\w.@+-]{1,128}$/.test(value))) output[key] = value;
  }
  const tags = record(source.tags), safeTags: RecordValue = {};
  if (context.service) safeTags.service = context.service;
  const route = diagnosticRoute(tags.route) ?? diagnosticRoute(context.route);
  if (route) safeTags.route = route;
  if (typeof tags.operation === "string" && OPERATIONS.has(tags.operation)) safeTags.operation = tags.operation;
  else if (source.logger === "console") safeTags.operation = "console.error";
  else if (context.service === "web.browser") safeTags.operation = "browser.unhandled";
  if (typeof tags["http.method"] === "string" && METHODS.has(tags["http.method"])) safeTags["http.method"] = tags["http.method"];
  if (typeof tags["http.status_code"] === "string" && /^[1-5]\d\d$/.test(tags["http.status_code"])) safeTags["http.status_code"] = tags["http.status_code"];
  if (typeof tags.jobName === "string" && /^[a-z.]{1,80}$/.test(tags.jobName)) safeTags.jobName = tags.jobName;
  const values = record(source.exception).values;
  const entries = Array.isArray(values) ? values : [];
  const code = errorCode(hint?.originalException, record(entries[0]).value);
  if (code) {
    safeTags["error.code"] = code;
    output.fingerprint = ["{{ default }}", context.service ?? "unknown", code];
  }
  if (entries.length) output.exception = { values: entries.slice(0, 8).map((raw) => {
    const entry = record(raw), mechanism = record(entry.mechanism), frames = record(entry.stacktrace).frames;
    return {
      type: typeof entry.type === "string" && /^[\w.$]{1,80}$/.test(entry.type) ? entry.type : "Error",
      value: code ? `${ERROR_CODES[code]} (${code})` : "Error details omitted for privacy",
      ...(typeof mechanism.handled === "boolean" ? { mechanism: { type: "generic", handled: mechanism.handled } } : {}),
      ...(Array.isArray(frames) ? { stacktrace: { frames: frames.slice(-80).map((rawFrame) => {
        const frame = record(rawFrame), safe: RecordValue = {};
        const filename = codeLocation(frame.abs_path ?? frame.filename, context.assetOrigin);
        if (filename) { safe.filename = filename; safe.abs_path = filename; }
        if (typeof frame.function === "string" && /^[\w.$<> -]{1,120}$/.test(frame.function)) safe.function = frame.function;
        for (const key of ["lineno", "colno"]) if (typeof frame[key] === "number" && Number.isFinite(frame[key])) safe[key] = frame[key];
        if (typeof frame.in_app === "boolean") safe.in_app = frame.in_app;
        return safe;
      }) } } : {}),
    };
  }) };
  else output.message = code ? `${ERROR_CODES[code]} (${code})` : "Domi Ops error; details omitted for privacy";
  const request = record(source.request);
  const method = request.method ?? safeTags["http.method"];
  if (typeof method === "string" && METHODS.has(method)) output.request = { method };
  if (Object.keys(safeTags).length) output.tags = safeTags;
  if (Array.isArray(source.breadcrumbs)) {
    const breadcrumbs = source.breadcrumbs.map((value) => scrubDiagnosticBreadcrumb(record(value))).filter(Boolean).slice(-15);
    if (breadcrumbs.length) output.breadcrumbs = breadcrumbs;
  }
  const images = record(source.debug_meta).images;
  if (Array.isArray(images)) {
    const safe = images.flatMap((raw) => {
      const image = record(raw), file = codeLocation(image.code_file, context.assetOrigin);
      return image.type === "sourcemap" && typeof image.debug_id === "string" &&
        /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(image.debug_id) && file
        ? [{ type: "sourcemap", debug_id: image.debug_id, code_file: file }] : [];
    }).slice(0, 50);
    if (safe.length) output.debug_meta = { images: safe };
  }
  return output as T;
}
