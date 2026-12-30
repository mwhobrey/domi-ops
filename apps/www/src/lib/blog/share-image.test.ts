import { describe, expect, it } from "vitest";
import { renderPostShareImage } from "./share-image";

describe("renderPostShareImage", () => {
  it("404s the Caregivers Day card before America/Chicago midnight on February 19, 2027", async () => {
    for (const now of [
      new Date("2026-11-24T15:00:00.000Z"),
      new Date("2027-02-19T00:00:00.000Z"),
      new Date("2027-02-19T05:59:59.000Z"),
    ]) {
      const res = renderPostShareImage("national-caregivers-day-coordination", now);
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe("private, no-cache, no-store");
    }
  });

  it("404s an unknown slug", () => {
    expect(renderPostShareImage("does-not-exist", new Date("2026-11-24T15:00:00.000Z")).status).toBe(404);
  });

  it("renders a 1200x630 PNG for a published post", async () => {
    const res = renderPostShareImage("why-i-built-domi-ops", new Date("2026-11-24T15:00:00.000Z"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await res.arrayBuffer());
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  }, 30_000);

  it("renders the Caregivers Day card from its Chicago midnight", () => {
    const res = renderPostShareImage("national-caregivers-day-coordination", new Date("2027-02-19T06:00:00.000Z"));
    expect(res.status).toBe(200);
  });

  it("404s the Poison Prevention Week card before America/Chicago midnight on March 23, 2027", () => {
    for (const now of [
      new Date("2026-11-26T16:00:00.000Z"),
      new Date("2027-03-23T00:00:00.000Z"),
      new Date("2027-03-23T04:59:59.000Z"),
    ]) {
      const res = renderPostShareImage("poison-prevention-household-routine", now);
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe("private, no-cache, no-store");
    }
  });

  it("renders the Poison Prevention Week card from its Chicago midnight", async () => {
    const res = renderPostShareImage("poison-prevention-household-routine", new Date("2027-03-23T05:00:00.000Z"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await res.arrayBuffer());
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  }, 30_000);

  it("404s the January homeschool card before America/Chicago midnight on January 7, 2027", () => {
    for (const now of [
      new Date("2026-12-19T16:00:00.000Z"),
      new Date("2027-01-07T00:00:00.000Z"),
      new Date("2027-01-07T05:59:59.000Z"),
    ]) {
      const res = renderPostShareImage("mid-year-homeschool-records-check-in", now);
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe("private, no-cache, no-store");
    }
  });

  it("renders the January homeschool card from its Chicago midnight", async () => {
    const res = renderPostShareImage("mid-year-homeschool-records-check-in", new Date("2027-01-07T06:00:00.000Z"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await res.arrayBuffer());
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  }, 30_000);

  it("404s the 2027 household setup card before America/Chicago midnight on December 30, 2026", () => {
    for (const now of [
      new Date("2026-12-20T16:00:00.000Z"),
      new Date("2026-12-30T00:00:00.000Z"),
      new Date("2026-12-30T05:59:59.000Z"),
    ]) {
      const res = renderPostShareImage("2027-household-setup", now);
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe("private, no-cache, no-store");
    }
  });

  it("renders the 2027 household setup card from its Chicago midnight", async () => {
    const res = renderPostShareImage("2027-household-setup", new Date("2026-12-30T06:00:00.000Z"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await res.arrayBuffer());
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  }, 30_000);
});
