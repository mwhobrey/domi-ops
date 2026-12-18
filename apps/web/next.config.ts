import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

/** Turbo runs Next from apps/web; load monorepo root .env before reading API_URL. */
function loadRepoEnv(): void {
  const envPath = resolve(__dirname, "../../.env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    if (process.env[key] !== undefined) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadRepoEnv();

const apiUrl = process.env.API_URL ?? "http://localhost:4000";

const publicAppUrl = process.env.PUBLIC_APP_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  output: "standalone",
  // This repository is public; code-only maps let Sentry symbolize browser errors without an upload token.
  productionBrowserSourceMaps: true,
  /**
   * Off: Caddy (deploy/Caddyfile*.example, `encode gzip zstd`) already compresses every response.
   * Next's own compression wraps the response so that each proxied /api rewrite stacks "close"
   * listeners on it and Node warns "11 close listeners added to [ServerResponse]" on every request
   * (WHO-438: 5000 Sentry events a day). If you serve this app with no proxy in front, put one in
   * (or set this back to true and accept the warning).
   */
  compress: false,
  transpilePackages: ["@domi-ops/marketing-ui"],
  /** Suppress Next dev cross-origin warnings when browsing via 127.0.0.1 before redirect. */
  allowedDevOrigins: ["127.0.0.1", "[::1]"],
  env: {
    NEXT_PUBLIC_APP_URL: publicAppUrl,
    PUBLIC_APP_URL: publicAppUrl,
    NEXT_PUBLIC_DEMO_MODE: process.env.DEMO_MODE === "true" ? "true" : "false",
    NEXT_PUBLIC_SENTRY_RELEASE: process.env.SENTRY_RELEASE ?? "domi-ops@unversioned",
    /** RevenueCat public SDK keys — only used inside the Capacitor shell (WHO-290). */
    NEXT_PUBLIC_REVENUECAT_IOS_KEY: process.env.NEXT_PUBLIC_REVENUECAT_IOS_KEY ?? "",
    NEXT_PUBLIC_REVENUECAT_ANDROID_KEY: process.env.NEXT_PUBLIC_REVENUECAT_ANDROID_KEY ?? "",
    /**
     * Optional bake for global-error.tsx (layout may not mount). Runtime client init prefers
     * SENTRY_DSN from the web container env (WHO-292).
     */
    NEXT_PUBLIC_SENTRY_DSN:
      process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || "",
  },
  async headers() {
    return [
      {
        source: "/ai/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/login",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/ethics",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "private, no-store" }],
      },
      {
        // Share-card art: stable path, cached a day with a week of stale-while-revalidate.
        source: "/og/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/.well-known/oauth-protected-resource/:path*",
        destination: `${apiUrl}/.well-known/oauth-protected-resource/:path*`,
      },
      {
        source: "/.well-known/oauth-authorization-server/auth",
        destination: `${apiUrl}/.well-known/oauth-authorization-server/auth`,
      },
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
      // API liveness check lives at /api/healthz (apps/api/src/routes/health.ts), covered by
      // the /api/:path* rewrite above. It used to be a bare "/health" with its own rewrite
      // here — that collided with the app's own /health page (the Health module), which this
      // rewrite silently shadowed. Moved + this dead entry removed 2026-08-30.
      // /auth/* is handled by app/auth/[[...path]]/route.ts (forwards Set-Cookie to browser origin)
    ];
  },
};

export default nextConfig;
