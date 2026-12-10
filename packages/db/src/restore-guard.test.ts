import { afterEach, expect, it, vi } from "vitest";
import { createCachedRestoreVerification } from "./restore-guard.js";

afterEach(() => vi.useRealTimers());
it("keeps request/job checks local while startup and interval checks verify once", async () => {
  vi.useFakeTimers();
  const verify = vi.fn(async () => {});
  const guard = createCachedRestoreVerification(verify);
  try {
    expect(() => guard.assertSafe()).toThrow();
    await guard.start();
    for (let index = 0; index < 1000; index++) guard.assertSafe();
    expect(verify).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(verify).toHaveBeenCalledTimes(2);
  } finally { await guard.close(); }
});
it("shares one full verification across concurrent callers", async () => {
  let release!: () => void;
  const verify = vi.fn(() => new Promise<void>(resolve => { release = resolve; }));
  const guard = createCachedRestoreVerification(verify);
  const first = guard.verifyNow(), second = guard.verifyNow();
  expect(first).toBe(second);
  await Promise.resolve();
  expect(verify).toHaveBeenCalledTimes(1);
  release(); await first;
  guard.assertSafe(); await guard.close();
});
it("fails closed when cached success is stale without doing request-time work", async () => {
  let now = 0;
  const verify = vi.fn(async () => {}), guard = createCachedRestoreVerification(verify, () => now);
  await guard.verifyNow(); now = 89_999; guard.assertSafe();
  now = 90_000;
  expect(() => guard.assertSafe()).toThrow("stale");
  expect(verify).toHaveBeenCalledTimes(1);
  await guard.close();
});
it("invalidates a successful snapshot on failed verification and recovers only after success", async () => {
  vi.useFakeTimers();
  const verify = vi.fn(async () => {}), guard = createCachedRestoreVerification(verify);
  try {
    await guard.start(); guard.assertSafe();
    verify.mockRejectedValueOnce(new Error("Synthetic Spaces throttle"));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(() => guard.assertSafe()).toThrow();
    for (let index = 0; index < 10; index++) expect(() => guard.assertSafe()).toThrow();
    expect(verify).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30_000); guard.assertSafe();
    expect(verify).toHaveBeenCalledTimes(3);
  } finally { await guard.close(); }
});
it("retries failed startup in the background and closes without leaving a poller", async () => {
  vi.useFakeTimers();
  const verify = vi.fn(async () => {}).mockRejectedValueOnce(new Error("Synthetic control outage"));
  const guard = createCachedRestoreVerification(verify);
  await expect(guard.start()).rejects.toThrow("verification failed");
  expect(() => guard.assertSafe()).toThrow();
  await vi.advanceTimersByTimeAsync(30_000); guard.assertSafe();
  await guard.close();
  expect(() => guard.assertSafe()).toThrow();
  await expect(guard.start()).rejects.toThrow("closed");
  await vi.advanceTimersByTimeAsync(90_000);
  expect(verify).toHaveBeenCalledTimes(2);
});
