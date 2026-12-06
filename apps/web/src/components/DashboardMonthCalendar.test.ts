import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { HouseholdTimeProvider } from "./HouseholdTimeProvider";
import { DashboardMonthCalendar } from "./DashboardMonthCalendar";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

it("opens the household month when the device and household are on opposite sides of midnight", () => {
  vi.useFakeTimers();
  vi.stubEnv("TZ", "UTC");
  vi.setSystemTime(new Date("2027-01-01T00:30:00Z"));
  expect(new Date().getMonth()).toBe(0);
  // The provider requires children in its props type, even with createElement.
  // eslint-disable-next-line react/no-children-prop
  const html = renderToStaticMarkup(createElement(HouseholdTimeProvider, {
    timeZone: "America/Chicago",
    children: createElement(DashboardMonthCalendar),
  }));
  expect(html).toContain("December 2026");
  expect(html).not.toContain("January 2027");
});
