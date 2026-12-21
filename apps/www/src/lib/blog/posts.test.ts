import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublishedPost, listPublishedPosts, loadAllPosts } from "./posts";

const fixtures: string[] = [];

function writeFixture(entries: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "domi-ops-blog-"));
  fixtures.push(dir);
  for (const [name, contents] of Object.entries(entries)) {
    fs.writeFileSync(path.join(dir, name), contents);
  }
  return dir;
}

afterEach(() => {
  for (const dir of fixtures.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const future = `---
title: Future Post
slug: future-post
date: 2027-02-19
description: Not yet.
---

# Future Post

Hidden for now.
`;

const past = `---
title: Already Out
slug: already-out
date: 2026-01-15
description: Published earlier.
---

# Already Out

Visible.
`;

describe("published post helpers", () => {
  it("loads every document but only lists and returns published posts", () => {
    const dir = writeFixture({
      "future-post.md": future,
      "already-out.md": past,
    });
    const all = loadAllPosts(dir);
    expect(all.map((post) => post.slug)).toEqual(["future-post", "already-out"]);

    const now = new Date("2026-11-23T16:00:00.000Z");
    const published = listPublishedPosts(now, dir);
    expect(published.map((post) => post.slug)).toEqual(["already-out"]);
    expect(getPublishedPost("already-out", now, dir)?.title).toBe("Already Out");
    expect(getPublishedPost("future-post", now, dir)).toBeNull();
  });

  it("includes a post at Chicago midnight on its date", () => {
    const dir = writeFixture({ "future-post.md": future });
    const justBefore = new Date("2027-02-19T05:59:59.000Z");
    const atMidnight = new Date("2027-02-19T06:00:00.000Z");
    expect(getPublishedPost("future-post", justBefore, dir)).toBeNull();
    expect(getPublishedPost("future-post", atMidnight, dir)?.slug).toBe("future-post");
  });

  it("skips a malformed file, logs the filename, and still returns valid posts", () => {
    const dir = writeFixture({
      "already-out.md": past,
      "broken.md": "this is not a post\n",
    });
    const errors: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
    });
    try {
      const all = loadAllPosts(dir);
      expect(all.map((post) => post.slug)).toEqual(["already-out"]);
      const now = new Date("2026-11-23T16:00:00.000Z");
      expect(listPublishedPosts(now, dir).map((post) => post.slug)).toEqual(["already-out"]);
      expect(errors.some((line) => line.includes("broken.md"))).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it("reads the real Caregivers Day draft as unpublished before February 19, 2027", () => {
    const now = new Date("2026-11-23T16:00:00.000Z");
    expect(getPublishedPost("national-caregivers-day-coordination", now)).toBeNull();
    expect(listPublishedPosts(now).some((post) => post.slug === "national-caregivers-day-coordination")).toBe(
      false,
    );
    const live = getPublishedPost(
      "national-caregivers-day-coordination",
      new Date("2027-02-19T00:00:00.000-06:00"),
    );
    expect(live?.title).toBe("National Caregivers Day: Caregiving Is Also Coordination");
    expect(live?.author).toBe("Mike Whobrey");
    expect(live?.body).toContain("By Mike Whobrey");
    expect(live?.body).not.toMatch(/^# /);
  });
  it("reads the real Poison Prevention Week draft as unpublished before March 23, 2027", () => {
    const now = new Date("2026-11-26T16:00:00.000Z");
    expect(getPublishedPost("poison-prevention-household-routine", now)).toBeNull();
    expect(listPublishedPosts(now).some((post) => post.slug === "poison-prevention-household-routine")).toBe(
      false,
    );
    // 2027-03-23 is CDT (UTC-5) after the March 14 DST change. UTC midnight is still March 22 in Chicago.
    expect(getPublishedPost("poison-prevention-household-routine", new Date("2027-03-23T00:00:00.000Z"))).toBeNull();
    expect(getPublishedPost("poison-prevention-household-routine", new Date("2027-03-23T04:59:59.000Z"))).toBeNull();
    const live = getPublishedPost(
      "poison-prevention-household-routine",
      new Date("2027-03-23T00:00:00.000-05:00"),
    );
    expect(live?.title).toBe("Poison Prevention Week: Turn Safe Storage Into a Household Routine");
    expect(live?.author).toBe("Mike Whobrey");
    expect(live?.date).toBe("2027-03-23");
    expect(live?.body).toContain("By Mike Whobrey");
    expect(live?.body).not.toMatch(/^# /);
  });

  it("reads the real January homeschool draft as unpublished before January 7, 2027", () => {
    const slug = "mid-year-homeschool-records-check-in";
    const now = new Date("2026-12-19T16:00:00.000Z");
    expect(getPublishedPost(slug, now)).toBeNull();
    expect(listPublishedPosts(now).some((post) => post.slug === slug)).toBe(false);
    // 2027-01-07 is CST (UTC-6). UTC midnight is still January 6 in Chicago.
    expect(getPublishedPost(slug, new Date("2027-01-07T00:00:00.000Z"))).toBeNull();
    expect(getPublishedPost(slug, new Date("2027-01-07T05:59:59.000Z"))).toBeNull();
    const live = getPublishedPost(slug, new Date("2027-01-07T00:00:00.000-06:00"));
    expect(live?.title).toBe("A January Check-In on Your Homeschool Records");
    expect(live?.author).toBe("Mike Whobrey");
    expect(live?.date).toBe("2027-01-07");
    expect(live?.body).not.toMatch(/^# /);
  });

  it("reads the real 2027 household setup draft as unpublished before December 30, 2026", () => {
    const slug = "2027-household-setup";
    const now = new Date("2026-12-20T16:00:00.000Z");
    expect(getPublishedPost(slug, now)).toBeNull();
    expect(listPublishedPosts(now).some((post) => post.slug === slug)).toBe(false);
    // 2026-12-30 is CST (UTC-6). UTC midnight is still December 29 in Chicago.
    expect(getPublishedPost(slug, new Date("2026-12-30T00:00:00.000Z"))).toBeNull();
    expect(getPublishedPost(slug, new Date("2026-12-30T05:59:59.000Z"))).toBeNull();
    const live = getPublishedPost(slug, new Date("2026-12-30T00:00:00.000-06:00"));
    expect(live?.title).toBe("A 2027 Household Setup: Calendar, Chores, and Health in One Place");
    expect(live?.author).toBe("Mike Whobrey");
    expect(live?.date).toBe("2026-12-30");
    expect(live?.body).not.toMatch(/^# /);
  });
});
