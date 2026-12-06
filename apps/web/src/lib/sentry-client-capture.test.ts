import { afterEach, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import { captureBrowserException } from "../components/SentryClientInit";

vi.mock("@sentry/nextjs", () => ({
  getClient: () => null, init: vi.fn(), captureException: vi.fn(),
  captureConsoleIntegration: () => ({ name: "synthetic-console" }),
}));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("keeps the boundary's module route while SDK configuration loads across navigation", async () => {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");
  const location = { pathname: "/health/private-record" };
  vi.stubGlobal("window", { location });
  let finishConfig!: (response: Response) => void;
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => { finishConfig = resolve; })));
  const error = new Error("fictional boundary error");
  const pending = captureBrowserException(error);
  location.pathname = "/calendar";
  finishConfig(Response.json({ dsn: "https://synthetic@example.test/1", release: "test-release" }));
  await pending;
  expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { operation: "browser.boundary", route: "/health" } });
});
