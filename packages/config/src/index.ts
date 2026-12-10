import { z } from "zod";
import { validateDevPublicAppUrl, oauthRedirectUris, inferDevWebProfile } from "./dev-url.js";
import { loadRootDotenv, resetRootDotenvFlag } from "./load-dotenv.js";
/** Reads a deployment offers when MCP_READ_SCOPES is not set. Health and calendar are never a default. */
export const MCP_DEFAULT_READ_SCOPE_NAMES = ["shopping:read", "chores:read", "notes:read"] as const;
export const MCP_READ_SCOPE_NAMES = [...MCP_DEFAULT_READ_SCOPE_NAMES, "health:read", "calendar:read"] as const;
/** Scopes the browser-reviewed write foundation may be configured with. */
export const MCP_REVIEWED_WRITE_SCOPE_NAMES = ["shopping:write", "chores:write"] as const;
export const MCP_WRITE_SCOPE_NAMES = [...MCP_REVIEWED_WRITE_SCOPE_NAMES, "health:write"] as const;
/**
 * What a member can switch on for one assistant connection. The OAuth scope is the outer
 * bound a connection holds; a scope with no enabled capability authorizes nothing.
 */
export const MCP_CAPABILITIES = {
  "shopping.read": { scope: "shopping:read", module: "core", access: "read" },
  "chores.read": { scope: "chores:read", module: "core", access: "read" },
  "notes.read": { scope: "notes:read", module: "core", access: "read" },
  "shopping.add": { scope: "shopping:write", module: "core", access: "write" },
  // Group label, times and logging status only. Never a medication name, strength or history.
  "health.groups.read": { scope: "health:read", module: "health", access: "read" },
  "health.groups.log": { scope: "health:write", module: "health", access: "write", requires: "health.groups.read" },
  // Merged busy intervals on chosen calendars only. Never a title, location, attendee or calendar name.
  "calendar.availability": { scope: "calendar:read", module: "calendar_sync", access: "read" },
} as const satisfies Record<string, { scope: string; module: "core" | "health" | "calendar_sync"; access: "read" | "write"; requires?: string }>;
export type McpModule = typeof MCP_CAPABILITIES[keyof typeof MCP_CAPABILITIES]["module"];
export type McpCapability = keyof typeof MCP_CAPABILITIES;
export const MCP_CAPABILITY_NAMES = Object.keys(MCP_CAPABILITIES) as McpCapability[];
/** Capabilities that complete in chat without a browser review. A separate ceiling from reviewed writes. */
export const MCP_DIRECT_ACTION_NAMES = ["shopping.add", "health.groups.log"] as const satisfies readonly McpCapability[];
export type McpDirectAction = typeof MCP_DIRECT_ACTION_NAMES[number];
export { subscriptionAllowsWork, type SubscriptionAccessState } from "./subscription-access.js";

export { loadRootDotenv, resetRootDotenvFlag } from "./load-dotenv.js";

export {
  DEV_WEB_PORT_DOCKER,
  DEV_WEB_PORT_NATIVE,
  devLoopbackOrigins,
  inferDevWebProfile,
  oauthRedirectUris,
  validateDevPublicAppUrl,
  type DevWebProfile,
} from "./dev-url.js";

export { googlePickerAppId } from "./google-picker-app-id.js";
export { dropNodeProcessWarnings, isNodeProcessWarning } from "./sentry-filters.js";

const deploymentMode = z.enum(["single", "shared", "dedicated"]);
const hostedTier = z.enum(["starter", "family", "family_school", "dedicated"]);
const syncMode = z.enum(["import_only", "manual", "bidirectional"]);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PUBLIC_APP_URL: z.string().url(),
    API_URL: z.string().url(),
    /** Marketing site origin — Stripe Checkout cancel_url target. Defaults to https://domi-ops.com. */
    PUBLIC_MARKETING_URL: z.string().url().optional(),
    /** Comma-separated extra Better Auth trustedOrigins beyond PUBLIC_APP_URL — e.g. the demo
     *  site (demo.domi-ops.com), which shares this API server but has its own public origin. */
    EXTRA_TRUSTED_ORIGINS: z.string().optional(),
    AUTH_REQUIRED: z
      .string()
      .optional()
      .transform((v) => v !== "false" && v !== "0"),
    /** Public email/password owner sign-up. Unset: true in development, false in production. */
    ALLOW_PUBLIC_SIGNUP: z
      .string()
      .optional()
      .transform((v): boolean | undefined => {
        if (v === "true" || v === "1") return true;
        if (v === "false" || v === "0") return false;
        return undefined;
      }),
    SESSION_SECRET: z.string().min(32).optional(),
    ENCRYPTION_KEY: z.string().min(16).optional(),
    DATABASE_URL: z.string().url(),
    /** Delegated assistant access is deployment opt-in; household consent is also required. */
    MCP_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_CLAUDE_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_CHATGPT_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_WRITES_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_WRITE_SCOPES: z.string().transform((value) => value.split(",").map((scope) => scope.trim()))
      .pipe(z.array(z.enum(MCP_REVIEWED_WRITE_SCOPE_NAMES)).min(1).max(2).refine((scopes) => new Set(scopes).size === scopes.length, "Duplicate MCP write scope")).optional(),
    /** Direct assistant actions; independent of MCP_WRITES_ENABLED, which never turns these on. */
    MCP_DIRECT_ACTIONS_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_DIRECT_ACTIONS: z.string().transform((value) => value.split(",").map((action) => action.trim()))
      .pipe(z.array(z.enum(MCP_DIRECT_ACTION_NAMES)).min(1).max(MCP_DIRECT_ACTION_NAMES.length).refine((actions) => new Set(actions).size === actions.length, "Duplicate MCP direct action")).optional(),
    MCP_GROK_BOT_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    MCP_READ_SCOPES: z.string().transform((value) => value.split(",").map((scope) => scope.trim()))
      .pipe(z.array(z.enum(MCP_READ_SCOPE_NAMES)).min(1).max(MCP_READ_SCOPE_NAMES.length).refine((scopes) => new Set(scopes).size === scopes.length, "Duplicate MCP read scope")).optional(),
    /** Only on a separate deployment populated exclusively with synthetic data. */
    MCP_SYNTHETIC_DEPLOYMENT: z.string().optional().transform((v) => v === "true" || v === "1"),
    DEPLOYMENT_MODE: deploymentMode.default("single"),
    /** Hosted product tier — optional until Family launch; Starter is default shared mode. */
    HOSTED_TIER: hostedTier.optional(),
    REDIS_URL: z.string().url().optional(),
    S3_ENDPOINT: z.string().url().optional(),
    S3_REGION: z.string().default("us-east-1"),
    S3_ACCESS_KEY: z.string().optional(),
    S3_SECRET_KEY: z.string().optional(),
    S3_BUCKET: z.string().default("domi-ops"),
    /** MyAllyFile functions base URL (ADR 006). Unset on hosted = production; set on self-host/dev to opt in. */
    MYALLYFILE_API_BASE: z.string().url().optional(),
    /** Withings developer app credentials (WHO-452). Each deployment registers its own app; both unset = feature off. */
    WITHINGS_CLIENT_ID: z.string().optional(),
    WITHINGS_CLIENT_SECRET: z.string().optional(),
    S3_FORCE_PATH_STYLE: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
    S3_PUBLIC_URL: z.string().url().optional(),
    /** Optional override for presigned browser uploads (defaults from S3_PUBLIC_URL). */
    S3_PUBLIC_ENDPOINT: z.string().url().optional(),
    GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
    GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
    GOOGLE_OAUTH_REDIRECT_URI: z.string().url().optional(),
    /** Browser Google Picker API key (HTTP-referrer restricted in GCP). */
    GOOGLE_PICKER_API_KEY: z.string().optional(),
    /**
     * GCP project number for Google Picker `setAppId` (digits only).
     * Optional — derived from `GOOGLE_OAUTH_CLIENT_ID` prefix when unset.
     */
    GOOGLE_CLOUD_PROJECT_NUMBER: z.string().optional(),
    GOOGLE_CALENDAR_DEFAULT_SYNC_MODE: syncMode.default("import_only"),
    MODULES_ENABLED: z
      .string()
      .default("core,school,calendar_sync,drive,health,goals")
      .transform((s) =>
        s
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean),
      ),
    /** Per-file upload cap for Drive presign (bytes). Default 10 MB. */
    DRIVE_UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(10_485_760),
    /** Phase 2: hard-block uploads at quota. Phase 1 tracks bytes only. */
    DRIVE_QUOTA_ENFORCE: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
    /** Default household storage quota on bootstrap (bytes). Set null/0 for unlimited self-host. */
    DRIVE_DEFAULT_QUOTA_BYTES: z
      .string()
      .default("10737418240")
      .transform((v) => {
        if (!v || v === "null" || v === "0") return null;
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
      }),
    /** Warn threshold percent for settings storage meter. */
    DRIVE_QUOTA_WARN_PERCENT: z.coerce.number().int().min(1).max(100).default(90),
    /** Allow public share links (`GET /s/:token`). Self-host can disable. */
    DRIVE_PUBLIC_SHARES_ENABLED: z
      .string()
      .optional()
      .transform((v) => v !== "false" && v !== "0"),
    /** Legacy display name → Google email, e.g. Mom:mom@gmail.com,Dad:dad@gmail.com */
    HOUSEHOLD_MEMBER_EMAIL_MAP: z.string().optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM: z.string().email().optional(),
    // WHO-253 — error monitoring (Sentry). Optional: unset means no-op, same pattern as SMTP_*.
    SENTRY_DSN: z.string().optional(),
    SENTRY_RELEASE: z.string().optional(),
    EMAIL_VERIFICATION_REQUIRED: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
    /** Local dev: native (npm run dev :3000) or docker (compose web :3001) — validates PUBLIC_APP_URL in development */
    DOMI_OPS_DEV_PROFILE: z.enum(["native", "docker"]).optional(),
    /** Open-Meteo forecast (optional dashboard weather widget) */
    WEATHER_LATITUDE: z.string().optional(),
    WEATHER_LONGITUDE: z.string().optional(),
    WEATHER_LOCATION_LABEL: z.string().max(64).optional(),
    /** Web Push (VAPID) — optional; notice push disabled when unset */
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().optional(),
    /** FCM HTTP v1 (preferred) — Firebase project id + service account JSON (string or file path). */
    FCM_PROJECT_ID: z.string().optional(),
    FCM_SERVICE_ACCOUNT_JSON: z.string().optional(),
    /** @deprecated Legacy FCM server key — prefer FCM_PROJECT_ID + FCM_SERVICE_ACCOUNT_JSON. */
    FCM_SERVER_KEY: z.string().optional(),
    /** APNs key id for Capacitor iOS push (WHO-289). */
    APNS_KEY_ID: z.string().optional(),
    APNS_TEAM_ID: z.string().optional(),
    APNS_BUNDLE_ID: z.string().optional(),
    /** Path or PEM contents for APNs .p8 key (WHO-289). */
    APNS_P8_KEY: z.string().optional(),
    /** RevenueCat webhook shared secret (WHO-290). */
    REVENUECAT_WEBHOOK_SECRET: z.string().optional(),
    REVENUECAT_ALLOWED_PRODUCT_IDS: z.string().optional(),
    REVENUECAT_ALLOWED_APP_IDS: z.string().optional(),
    REVENUECAT_ENTITLEMENT_ID: z.string().default("starter"),
    REVENUECAT_ENVIRONMENT: z.enum(["PRODUCTION", "SANDBOX"]).default("PRODUCTION"),
    /** Apple Sign in with Apple client id / Services ID (WHO-288). */
    APPLE_CLIENT_ID: z.string().optional(),
    APPLE_CLIENT_SECRET: z.string().optional(),
    APPLE_APP_BUNDLE_IDENTIFIER: z.string().optional(),
    DEMO_MODE: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
    DEMO_HOUSEHOLD_SLUG: z.string().default("rivera-demo"),
    DEMO_RESET_ENABLED: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
    /** One-time greenfield owner bootstrap (min 16 chars). See /setup and bootstrap:owner CLI. */
    SETUP_TOKEN: z.string().min(16).optional(),
    /** Stripe secret key (sk_live_… or sk_test_…). Required on hosted in production. */
    STRIPE_SECRET_KEY: z.string().optional(),
    /** Stripe webhook signing secret (whsec_…). Required on hosted in production. */
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    /** Stripe publishable key — exposed to browser via NEXT_PUBLIC_. */
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
    /** Stripe Price id for Starter monthly ($12/mo). */
    STRIPE_PRICE_STARTER_MONTHLY: z.string().optional(),
    /** Stripe Price id for Starter annual ($120/yr). */
    STRIPE_PRICE_STARTER_ANNUAL: z.string().optional(),
    FOUNDING_BETA_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    BILLING_LIFECYCLE_NOTICES_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    RETENTION_RECOVERY_POLICY_ENABLED: z.string().optional().transform((v) => v === "true" || v === "1"),
    RESTORE_GUARD_REQUIRED: z.string().optional().transform((v) => v === "true" || v === "1"),
    DELETION_LEDGER_DATABASE_URL: z.preprocess((v) => v === "" ? undefined : v, z.string().url().optional()),
    DELETION_LEDGER_INSTANCE_ID: z.preprocess((v) => v === "" ? undefined : v, z.string().uuid().optional()),
  })
  .superRefine((data, ctx) => {
    if (data.MCP_WRITES_ENABLED && (!data.MCP_ENABLED || data.DEMO_MODE || !data.ENCRYPTION_KEY || !data.MCP_WRITE_SCOPES?.length)) {
      ctx.addIssue({ code: "custom", path: ["MCP_WRITES_ENABLED"], message: "Reviewed writes require MCP, encryption, an explicit write-scope ceiling and a non-demo deployment" });
    }
    if (data.MCP_DIRECT_ACTIONS_ENABLED && (!data.MCP_ENABLED || data.DEMO_MODE || !data.MCP_DIRECT_ACTIONS?.length)) {
      ctx.addIssue({ code: "custom", path: ["MCP_DIRECT_ACTIONS_ENABLED"], message: "Direct assistant actions require MCP, an explicit action ceiling and a non-demo deployment" });
    }
    if (data.MCP_GROK_BOT_ENABLED && (!data.MCP_ENABLED || data.DEMO_MODE || !data.MCP_READ_SCOPES || data.MCP_READ_SCOPES.includes("notes:read"))) {
      ctx.addIssue({ code: "custom", path: ["MCP_GROK_BOT_ENABLED"], message: "Grok Bot requires MCP, a non-demo deployment and an explicit read ceiling without notes:read" });
    }
    if (data.MCP_ENABLED) {
      const url = new URL(data.PUBLIC_APP_URL);
      const devLoopback = data.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.protocol === "http:";
      if (url.username || url.password || url.search || url.hash || !["", "/"].includes(url.pathname) || (url.protocol !== "https:" && !devLoopback)) {
        ctx.addIssue({ code: "custom", path: ["PUBLIC_APP_URL"], message: "MCP requires a canonical HTTPS origin (HTTP loopback allowed outside production)" });
      }
    }
    if (data.NODE_ENV === "production") {
      if (!data.SESSION_SECRET || data.SESSION_SECRET.length < 32) {
        ctx.addIssue({
          code: "custom",
          message: "SESSION_SECRET (min 32 chars) is required in production",
          path: ["SESSION_SECRET"],
        });
      }
      if (!data.ENCRYPTION_KEY) {
        ctx.addIssue({
          code: "custom",
          message: "ENCRYPTION_KEY is required in production (OAuth token encryption)",
          path: ["ENCRYPTION_KEY"],
        });
      }
      if (data.AUTH_REQUIRED === false) {
        ctx.addIssue({
          code: "custom",
          message: "AUTH_REQUIRED cannot be disabled in production",
          path: ["AUTH_REQUIRED"],
        });
      }
    }
    if (data.NODE_ENV === "production" && data.DEPLOYMENT_MODE === "shared") {
      if (!data.STRIPE_SECRET_KEY) {
        ctx.addIssue({
          code: "custom",
          message: "STRIPE_SECRET_KEY is required in production hosted (DEPLOYMENT_MODE=shared)",
          path: ["STRIPE_SECRET_KEY"],
        });
      }
      if (!data.STRIPE_WEBHOOK_SECRET) {
        ctx.addIssue({
          code: "custom",
          message: "STRIPE_WEBHOOK_SECRET is required in production hosted (DEPLOYMENT_MODE=shared)",
          path: ["STRIPE_WEBHOOK_SECRET"],
        });
      }
    }
    // NOTE: no boot-time requirement that Google OAuth creds be set when calendar_sync is
    // enabled. The "calendar_sync" module name is historical — it gates the native calendar
    // (events, week view, etc.) as a whole, which works fully standalone; Google import/sync is
    // one optional feature within it, not a prerequisite for it. Every Google-touching route
    // already checks GOOGLE_OAUTH_CLIENT_ID/SECRET itself and degrades gracefully when unset
    // (calendar.ts, google-calendar-auth.ts, google-docs-auth.ts, reports.ts) — this block used
    // to crash-loop the whole API over a feature nothing downstream actually required. Confirmed
    // live 2026-08-29: hosted-prod had calendar_sync disabled entirely (not just Google import)
    // because Google OAuth was never set up, which meant paying customers got zero calendar.
  });

export type Env = z.infer<typeof envSchema>;

/** Direct actions an operator has switched on for this deployment. */
export function mcpDirectActions(env: Partial<Pick<Env, "MCP_DIRECT_ACTIONS_ENABLED" | "MCP_DIRECT_ACTIONS">>): readonly McpDirectAction[] {
  return env.MCP_DIRECT_ACTIONS_ENABLED ? env.MCP_DIRECT_ACTIONS ?? [] : [];
}

export function mcpSupportedScopes(env: Pick<Env, "MCP_READ_SCOPES"> & Partial<Pick<Env, "MCP_WRITES_ENABLED" | "MCP_WRITE_SCOPES" | "MCP_DIRECT_ACTIONS_ENABLED" | "MCP_DIRECT_ACTIONS">>) {
  const write = new Set<typeof MCP_WRITE_SCOPE_NAMES[number]>([
    ...(env.MCP_WRITES_ENABLED ? env.MCP_WRITE_SCOPES ?? [] : []),
    ...mcpDirectActions(env).map((action) => MCP_CAPABILITIES[action].scope),
  ]);
  return [...(env.MCP_READ_SCOPES ?? MCP_DEFAULT_READ_SCOPE_NAMES), ...MCP_WRITE_SCOPE_NAMES.filter((scope) => write.has(scope)), "offline_access" as const];
}

export const KNOWN_HOUSEHOLD_MODULES = [
  "core",
  "school",
  "calendar_sync",
  "drive",
  "health",
  "goals",
] as const;

/** One hosted household plan includes the complete public module catalog. */
export const HOSTED_HOUSEHOLD_MODULES = KNOWN_HOUSEHOLD_MODULES;

/** Deploy catalog ∩ known modules — used for household settings `availableModules`. */
export function deployAvailableModules(envModules: readonly string[]): string[] {
  return KNOWN_HOUSEHOLD_MODULES.filter((m) => envModules.includes(m));
}

export function isHostedDeployment(env: Pick<Env, "DEPLOYMENT_MODE">): boolean {
  return env.DEPLOYMENT_MODE === "shared" || env.DEPLOYMENT_MODE === "dedicated";
}

const MYALLYFILE_PROD_BASE = "https://us-central1-myallyfile.cloudfunctions.net";

/** MyAllyFile med sync (ADR 006): on for hosted by default, or anywhere MYALLYFILE_API_BASE is set. */
export function myallyfileApiBase(
  env: Pick<Env, "DEPLOYMENT_MODE" | "MYALLYFILE_API_BASE">,
): string | null {
  if (env.MYALLYFILE_API_BASE) return env.MYALLYFILE_API_BASE.replace(/\/+$/, "");
  return isHostedDeployment(env) ? MYALLYFILE_PROD_BASE : null;
}

/** Withings blood pressure sync (WHO-452): on wherever this deployment has its own Withings app credentials. */
export function withingsCredentials(
  env: Pick<Env, "WITHINGS_CLIENT_ID" | "WITHINGS_CLIENT_SECRET">,
): { clientId: string; clientSecret: string } | null {
  if (!env.WITHINGS_CLIENT_ID || !env.WITHINGS_CLIENT_SECRET) return null;
  return { clientId: env.WITHINGS_CLIENT_ID, clientSecret: env.WITHINGS_CLIENT_SECRET };
}

/** Settings toggle ceiling: deploy catalog ∩ subscription entitlements (hosted) or deploy only (self-host). */
export function householdModuleCeiling(
  env: Env,
  modulesEntitled: readonly string[] | null | undefined,
): string[] {
  const deploy = deployAvailableModules(env.MODULES_ENABLED);
  if (!isHostedDeployment(env) || !modulesEntitled?.length) {
    return deploy;
  }
  const entitled = new Set(modulesEntitled);
  return deploy.filter((m) => m === "core" || entitled.has(m));
}

export function isDriveQuotaEnforced(env: Env): boolean {
  return env.DRIVE_QUOTA_ENFORCE || isHostedDeployment(env);
}

/** In development, include all known modules so stale `.env` catalogs still list new modules. */
function ensureDevModuleCatalog(nodeEnv: string, modulesEnabled: string[]): string[] {
  if (nodeEnv !== "development") return modulesEnabled;
  const missing = KNOWN_HOUSEHOLD_MODULES.filter((m) => !modulesEnabled.includes(m));
  if (missing.length === 0) return modulesEnabled;
  console.warn(
    `[domi-ops config] MODULES_ENABLED missing known modules (${missing.join(", ")}); including them in development catalog`,
  );
  return [...new Set([...modulesEnabled, ...KNOWN_HOUSEHOLD_MODULES])];
}

let cached: Env | null = null;

/** Clears cached env (tests only). */
export function resetEnvCache(): void {
  cached = null;
  resetRootDotenvFlag();
}

export function loadEnv(raw?: NodeJS.ProcessEnv): Env {
  if (cached) return cached;
  if (raw === undefined) {
    loadRootDotenv();
  }
  const source = raw ?? process.env;
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment:\n${msg}`);
  }
  cached = {
    ...parsed.data,
    ALLOW_PUBLIC_SIGNUP:
      parsed.data.ALLOW_PUBLIC_SIGNUP ?? parsed.data.NODE_ENV !== "production",
    MODULES_ENABLED: ensureDevModuleCatalog(parsed.data.NODE_ENV, parsed.data.MODULES_ENABLED),
  };

  if (cached.NODE_ENV === "development") {
    const devWarnings = validateDevPublicAppUrl({
      nodeEnv: cached.NODE_ENV,
      publicAppUrl: cached.PUBLIC_APP_URL,
      devProfile: cached.DOMI_OPS_DEV_PROFILE,
      googleOAuthRedirectUri: cached.GOOGLE_OAUTH_REDIRECT_URI,
    });
    for (const msg of devWarnings) {
      console.warn(`[domi-ops config] ${msg}`);
    }
    const profile = cached.DOMI_OPS_DEV_PROFILE ?? inferDevWebProfile(cached.PUBLIC_APP_URL);
    const redirects = oauthRedirectUris(cached.PUBLIC_APP_URL);
    console.log(
      `[domi-ops config] dev web profile=${profile ?? "custom"} · PUBLIC_APP_URL=${cached.PUBLIC_APP_URL} · OAuth redirects: ${redirects.login} | ${redirects.calendar}`,
    );
  }

  return cached;
}

export function parseHouseholdModulesJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((m): m is string => typeof m === "string" && m.length > 0);
    }
  } catch {
    /* */
  }
  return ["core"];
}

export function isModuleEnabled(env: Env, module: string): boolean {
  return env.MODULES_ENABLED.includes(module);
}

/** Env cap ∩ entitlements ∩ household `modules_enabled`. Core is always on. */
export function isModuleEnabledForHousehold(
  env: Env,
  householdModules: string[],
  module: string,
  modulesEntitled?: readonly string[] | null,
): boolean {
  if (module === "core") return true;
  if (!isModuleEnabled(env, module)) return false;
  if (!householdModules.includes(module)) return false;
  if (isHostedDeployment(env) && modulesEntitled?.length && !modulesEntitled.includes(module)) {
    return false;
  }
  return true;
}

export function filterActiveHouseholdModules(
  env: Env,
  householdModules: string[],
  modulesEntitled?: readonly string[] | null,
): string[] {
  return householdModules.filter((m) =>
    isModuleEnabledForHousehold(env, householdModules, m, modulesEntitled),
  );
}

/** Normalize settings PATCH selection against deploy + entitlement ceiling. */
export function normalizeHouseholdModulesSelection(
  requested: string[] | undefined,
  ceiling: readonly string[],
): string[] | null {
  if (!requested) return null;
  const allowed = new Set(ceiling);
  allowed.add("core");
  const selected = new Set<string>(["core"]);
  for (const module of requested) {
    if (!(KNOWN_HOUSEHOLD_MODULES as readonly string[]).includes(module)) continue;
    if (!allowed.has(module)) return null;
    selected.add(module);
  }
  return [...selected];
}

export {
  IMPORTED_STUB_EMAIL_DOMAIN,
  importedStubEmail,
  isImportedStubEmail,
  slugLegacyName,
} from "./imported-stub.js";
export { parseHouseholdMemberEmailMap } from "./household-member-map.js";
export {
  collectLegacyNameCandidates,
  legacyDisplayNameMatches,
} from "./legacy-name-match.js";

export function isSmtpConfigured(env: Env): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM);
}

export function isStripeConfigured(env: Pick<Env, "STRIPE_SECRET_KEY" | "STRIPE_WEBHOOK_SECRET">): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}
