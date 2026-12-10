import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { GetBucketVersioningCommand, S3Client } from "@aws-sdk/client-s3";
import { BackupError, digest, endpoint, fail, ownedChild, verifyFiles } from "./source.mjs";

const execute = promisify(execFile);
const idPattern = /^[a-f0-9]{64}$/;
export function repositoryConfig(env, source) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(env.BACKUP_INSTANCE_ID ?? "") || !idPattern.test(env.BACKUP_REPOSITORY_ID ?? "") || !env.RESTIC_PASSWORD_FILE) fail("REPOSITORY_PIN_REQUIRED");
  if (!env.RESTIC_REPOSITORY?.startsWith("s3:")) fail("REMOTE_REPOSITORY_REQUIRED");
  const url = new URL(env.RESTIC_REPOSITORY.slice(3));
  const origin = endpoint(url.origin, env.NODE_ENV === "test"), bucket = url.pathname.split("/")[1];
  if (!/^[a-z0-9][a-z0-9.-]{2,62}$/.test(bucket ?? "") || bucket === source.bucket || url.username || url.password || url.search || url.hash || url.pathname.split("/").filter(Boolean).length < 2) fail("INDEPENDENT_REPOSITORY_REQUIRED");
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) fail("REPOSITORY_CREDENTIALS_REQUIRED");
  return { origin, bucket, id: env.BACKUP_REPOSITORY_ID, instanceId: env.BACKUP_INSTANCE_ID, tags: ["domi-files-v1", `source:${source.fingerprint}`] };
}
export async function restic(args, env) {
  const childEnv = Object.fromEntries(["PATH", "HOME", "TMPDIR", "RESTIC_REPOSITORY", "RESTIC_PASSWORD_FILE", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN", "AWS_DEFAULT_REGION"].filter(key => env[key]).map(key => [key, env[key]]));
  try { return (await execute("restic", ["--no-cache", "--pack-size", "8", "-o", "s3.connections=2", ...args], { env: childEnv, maxBuffer: 16777216, timeout: 1200000, windowsHide: true })).stdout; }
  catch (error) {
    const command = ["cat", "backup", "check", "snapshots", "restore", "forget", "prune"].includes(args[0]) ? args[0].toUpperCase() : "COMMAND";
    const reason = /no space left on device/i.test(error.stderr ?? "") ? "TEMP_SPACE" : /read-only file system/i.test(error.stderr ?? "") ? "READ_ONLY" : error.signal === "SIGKILL" || error.code === 137 ? "KILLED" : "FAILED";
    fail(`RESTIC_${command}_${reason}`);
  }
}
export async function assertRepository(env, config) {
  if (JSON.parse(await restic(["cat", "config"], env)).id !== config.id) fail("REPOSITORY_IDENTITY_MISMATCH");
  const client = new S3Client({ endpoint: config.origin, region: env.AWS_DEFAULT_REGION ?? "us-east-1", forcePathStyle: true, credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY } });
  try {
    const versioning = await client.send(new GetBucketVersioningCommand({ Bucket: config.bucket }));
    if (versioning.Status) fail("VERSIONED_REPOSITORY_RETENTION_UNSAFE");
  } catch (error) { if (error instanceof BackupError) throw error; fail("REPOSITORY_POLICY_UNVERIFIED"); }
  finally { client.destroy(); }
}
export function isManagedSnapshot(snapshot, config) {
  return idPattern.test(snapshot.id ?? "") && snapshot.hostname === config.instanceId && config.tags.every(tag => snapshot.tags?.includes(tag));
}
export async function snapshots(env) { return JSON.parse(await restic(["snapshots", "--json"], env)); }
export async function verifySnapshot(env, config, fingerprint, workRoot, snapshotId, recover) {
  if (!idPattern.test(snapshotId)) fail("EXPLICIT_SNAPSHOT_REQUIRED");
  const matches = (await snapshots(env)).filter(item => item.id === snapshotId);
  const snapshot = matches[0];
  if (matches.length !== 1 || !isManagedSnapshot(snapshot, config) || snapshot.paths?.length !== 1) fail("SNAPSHOT_IDENTITY_MISMATCH");
  const path = snapshot.paths[0];
  if (!path.startsWith(`${workRoot}/collect-`) || resolve(path) !== path || path.split("/").some(part => part === "..")) fail("UNSAFE_SNAPSHOT_PATH");
  const directory = await mkdtemp(join(workRoot, "verify-"));
  try {
    await restic(["restore", snapshotId, "--target", directory, "--verify"], env);
    const restored = ownedChild(directory, join(directory, path.replace(/^\/+/, "")));
    const result = await verifyFiles(restored, config.instanceId, fingerprint);
    return { ...result, ...(recover ? await recover(restored) : {}) };
  } finally { await rm(ownedChild(workRoot, directory), { recursive: true, force: true }); }
}
export async function createSnapshot(env, config, source, stage, workRoot) {
  const output = await restic(["backup", stage.directory, "--host", config.instanceId, ...config.tags.flatMap(tag => ["--tag", tag]), "--json"], env);
  const summary = output.trim().split("\n").map(line => JSON.parse(line)).findLast(line => line.message_type === "summary");
  const snapshotId = summary?.snapshot_id;
  if (!idPattern.test(snapshotId ?? "")) fail("BACKUP_SNAPSHOT_NOT_CONFIRMED");
  await restic(["check"], env);
  const restored = await verifySnapshot(env, config, source.fingerprint, workRoot, snapshotId);
  if (restored.objects !== stage.manifest.objects.length || restored.bytes !== stage.bytes) fail("BACKUP_RESTORE_MISMATCH");
  return { version: 1, ok: true, snapshotId, repositoryId: config.id, instanceId: config.instanceId, sourceFingerprint: source.fingerprint, verifiedAt: new Date().toISOString(), ...restored };
}
export function retentionPlan(items, config, fingerprint, receipt, now = Date.now()) {
  if (receipt?.ok !== true || receipt.repositoryId !== config.id || receipt.instanceId !== config.instanceId || receipt.sourceFingerprint !== fingerprint || !idPattern.test(receipt.snapshotId ?? "") || now - Date.parse(receipt.verifiedAt) > 36 * 3600000 || Date.parse(receipt.verifiedAt) > now + 300000 || !Number.isFinite(Date.parse(receipt.verifiedAt))) fail("RECENT_VERIFIED_BACKUP_REQUIRED");
  const current = items.find(item => item.id === receipt.snapshotId);
  if (!current || !isManagedSnapshot(current, config) || now - Date.parse(current.time) > 36 * 3600000) fail("RECENT_VERIFIED_BACKUP_REQUIRED");
  const cutoff = now - 7 * 86400000;
  const candidates = items.filter(item => {
    if (!isManagedSnapshot(item, config)) return false;
    const time = Date.parse(item.time);
    if (!Number.isFinite(time) || time > now + 300000) fail("INVALID_SNAPSHOT_TIME");
    return time < cutoff && item.id !== receipt.snapshotId;
  }).map(item => item.id).sort();
  const plan = { version: 1, repositoryId: config.id, instanceId: config.instanceId, sourceFingerprint: fingerprint, generatedAt: new Date(now).toISOString(), cutoff: new Date(cutoff).toISOString(), verifiedSnapshot: receipt.snapshotId, candidates };
  return { ...plan, hash: digest(JSON.stringify(plan)) };
}
export async function applyRetention(env, config, source, receipt, plan, expectedHash, now = Date.now()) {
  const { hash, ...body } = plan;
  if (expectedHash !== hash || digest(JSON.stringify(body)) !== hash || now - Date.parse(plan.generatedAt) > 1800000 || Date.parse(plan.generatedAt) > now || !Number.isFinite(Date.parse(plan.generatedAt))) fail("RETENTION_PLAN_NOT_CONFIRMED");
  const current = retentionPlan(await snapshots(env), config, source.fingerprint, receipt, Date.parse(plan.generatedAt));
  if (current.hash !== hash) fail("RETENTION_PLAN_CHANGED");
  if (plan.candidates.length) {
    await restic(["forget", ...plan.candidates], env);
  }
  // Also finish a previous run interrupted after forget but before prune.
  await restic(["prune", "--max-unused", "0"], env);
  await restic(["check", "--read-data"], env);
  const remaining = await snapshots(env);
  if (plan.candidates.some(id => remaining.some(item => item.id === id)) || !remaining.some(item => item.id === receipt.snapshotId)) fail("RETENTION_VERIFICATION_FAILED");
  return { ok: true, removedSnapshots: plan.candidates.length, retainedVerifiedSnapshot: receipt.snapshotId };
}
