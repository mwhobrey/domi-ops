import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { collect, digest, endpoint, inventory, ownedChild, sourceConfig, verifyFiles } from "./source.mjs";
import { repositoryConfig, retentionPlan } from "./repository.mjs";

const fingerprint = digest("http://source:9000/live-fixture");
const instanceId = "00000000-0000-4000-8000-000000000001";
const source = { bucket: "live-fixture", fingerprint, maxBytes: 1000, maxObjects: 10 };
const repository = { id: "a".repeat(64), instanceId, tags: ["domi-files-v1", `source:${fingerprint}`] };
test("production endpoints and identity pins cannot silently select another source", () => {
  assert.throws(() => endpoint("http://source:9000"));
  assert.throws(() => endpoint("https://user:secret@source.example"));
  assert.throws(() => sourceConfig({ BACKUP_SOURCE_ENDPOINT: "https://source.example", BACKUP_SOURCE_BUCKET: "live-fixture", BACKUP_SOURCE_FINGERPRINT: fingerprint }));
  assert.throws(() => repositoryConfig({ BACKUP_INSTANCE_ID: instanceId, BACKUP_REPOSITORY_ID: "a".repeat(64), RESTIC_PASSWORD_FILE: "/password", RESTIC_REPOSITORY: "s3:https://archive.example/live-fixture/repo" }, source));
});
test("collection is bounded before file reads and rejects incomplete pagination", async () => {
  await assert.rejects(inventory({ async send() { return { Contents: [{ Key: "large", ETag: '"v1"', Size: 1001 }] }; } }, source), /LIMIT/);
  await assert.rejects(inventory({ async send() { return { IsTruncated: true }; } }, source), /INCOMPLETE/);
  await assert.rejects(inventory({ async send() { return { IsTruncated: true, NextContinuationToken: "same" }; } }, source), /INCOMPLETE/);
});
test("collection streams bytes to hashed paths and restored content must match its manifest", async () => {
  const root = await mkdtemp(join(tmpdir(), "domi-file-backup-test-"));
  const body = Buffer.from("synthetic private content"), key = "../never-a-filesystem-path";
  const item = { Key: key, ETag: '"v1"', Size: body.length };
  const client = { async send(command) {
    if (command instanceof ListObjectsV2Command) return { Contents: [item] };
    assert.ok(command instanceof GetObjectCommand); assert.equal(command.input.IfMatch, item.ETag);
    return { Body: Readable.from([body]), ETag: item.ETag, ContentLength: body.length };
  } };
  try {
    const staged = await collect(client, source, root, instanceId);
    assert.deepEqual(await readdir(join(staged.directory, "objects")), [digest(key)]);
    assert.deepEqual(await verifyFiles(staged.directory, instanceId, fingerprint), { objects: 1, bytes: body.length });
    await writeFile(join(staged.directory, "objects", digest(key)), Buffer.alloc(body.length));
    await assert.rejects(verifyFiles(staged.directory, instanceId, fingerprint), /MISMATCH/);
  } finally { await rm(ownedChild(tmpdir(), root), { recursive: true, force: true }); }
});
test("a source mutation during collection cannot create a verified backup", async () => {
  const root = await mkdtemp(join(tmpdir(), "domi-file-backup-test-")); let lists = 0;
  try {
    await assert.rejects(collect({ async send(command) {
      if (command instanceof ListObjectsV2Command) return { Contents: lists++ ? [] : [{ Key: "file", ETag: '"v1"', Size: 1 }] };
      return { Body: Readable.from([Buffer.from("x")]), ETag: '"v1"', ContentLength: 1 };
    } }, source, root, instanceId), /SOURCE_CHANGED/);
  } finally { await rm(ownedChild(tmpdir(), root), { recursive: true, force: true }); }
});
const now = Date.parse("2026-12-10T12:00:00Z");
const snapshot = (id, days, patch = {}) => ({ id: id.repeat(64), hostname: instanceId, tags: repository.tags, time: new Date(now - days * 86400000).toISOString(), ...patch });
const receipt = { ok: true, snapshotId: "1".repeat(64), repositoryId: repository.id, instanceId, sourceFingerprint: fingerprint, verifiedAt: new Date(now).toISOString() };
test("absolute seven-day retention preserves recent, unrelated and verified snapshots", () => {
  const items = [snapshot("1", 0), snapshot("2", 8), snapshot("3", 6), snapshot("4", 9, { hostname: "unrelated" }), snapshot("5", 9, { tags: ["unrelated"] }), snapshot("6", 7)];
  const plan = retentionPlan(items, repository, fingerprint, receipt, now);
  assert.deepEqual(plan.candidates, ["2".repeat(64)]);
  assert.equal(plan.cutoff, "2026-12-03T12:00:00.000Z");
});
test("retention refuses stale receipts, missing verified snapshots and impossible snapshot dates", () => {
  assert.throws(() => retentionPlan([snapshot("1", 0)], repository, fingerprint, { ...receipt, verifiedAt: new Date(now - 37 * 3600000).toISOString() }, now), /RECENT/);
  assert.throws(() => retentionPlan([], repository, fingerprint, receipt, now), /RECENT/);
  assert.throws(() => retentionPlan([snapshot("1", 0), snapshot("2", -1)], repository, fingerprint, receipt, now), /TIME/);
  assert.throws(() => retentionPlan([snapshot("1", 0)], repository, fingerprint, { ...receipt, repositoryId: "b".repeat(64) }, now), /RECENT/);
});
test("cleanup refuses a work root or a path outside its owned parent", () => {
  assert.throws(() => ownedChild("/work", "/work"));
  assert.throws(() => ownedChild("/work", "/other"));
});
