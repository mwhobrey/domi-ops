import { readFile, rm, statfs } from "node:fs/promises";
import { join } from "node:path";
import { BackupError, collect, fail, ownedChild, privateWorkRoot, recoverFiles, sourceClient, sourceConfig, writeReceipt } from "./source.mjs";
import { applyRetention, assertRepository, createSnapshot, repositoryConfig, retentionPlan, snapshots, verifySnapshot } from "./repository.mjs";

const [mode, ...flags] = process.argv.slice(2), env = process.env;
let client, stage, workRoot;
try {
  if (mode === "identify") {
    const { endpoint, digest } = await import("./source.mjs");
    const origin = endpoint(env.BACKUP_SOURCE_ENDPOINT, env.NODE_ENV === "test");
    if (!/^[a-z0-9][a-z0-9.-]{2,62}$/.test(env.BACKUP_SOURCE_BUCKET ?? "")) fail("INVALID_SOURCE_BUCKET");
    console.log(JSON.stringify({ sourceFingerprint: digest(`${origin}/${env.BACKUP_SOURCE_BUCKET}`) }));
  } else if (mode === "configuration-check") {
    const source = sourceConfig(env), repository = repositoryConfig(env, source);
    if ((await readFile(env.RESTIC_PASSWORD_FILE, "utf8")).trim().length < 32) fail("STRONG_BACKUP_PASSWORD_REQUIRED");
    sourceClient(env, source).destroy();
    for (const stage of ["START", "SUCCESS", "FAILURE"]) {
      if (new URL(env[`BACKUP_MONITOR_${stage}_URL`]).protocol !== "https:") fail("SECURE_MONITOR_REQUIRED");
    }
    console.log(JSON.stringify({ mode, ok: true, repositoryId: repository.id, sourceFingerprint: source.fingerprint }));
  } else if (mode === "signal") {
    const stage = flags[0];
    if (!["start", "success", "failure"].includes(stage)) fail("MONITOR_STAGE_REQUIRED");
    const url = new URL(env[`BACKUP_MONITOR_${stage.toUpperCase()}_URL`]);
    if (url.protocol !== "https:" && !(env.NODE_ENV === "test" && url.protocol === "http:" && ["127.0.0.1", "monitor"].includes(url.hostname))) fail("SECURE_MONITOR_REQUIRED");
    const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "error" });
    await response.body?.cancel();
    if (!response.ok) fail("MONITOR_SIGNAL_FAILED");
    console.log(JSON.stringify({ mode, stage, ok: true }));
  } else {
  if (!["snapshot", "verify", "recover", "retention-plan", "retention-apply", "retention-scheduled"].includes(mode)) fail("EXPLICIT_BACKUP_MODE_REQUIRED");
  const source = sourceConfig(env), repository = repositoryConfig(env, source);
  workRoot = await privateWorkRoot(env.BACKUP_WORK_ROOT);
  if (env.NODE_ENV !== "test" && (await statfs(workRoot)).type !== 0x01021994) fail("MEMORY_BACKED_STAGING_REQUIRED");
  if (env.NODE_ENV !== "test") {
    let swap, limits;
    try { swap = await readFile("/sys/fs/cgroup/memory.swap.max", "utf8"); limits = await readFile("/proc/self/limits", "utf8"); }
    catch { fail("PRIVATE_MEMORY_POLICY_UNVERIFIED"); }
    if (swap.trim() !== "0" || !/Max core file size\s+0\s+0\s+bytes/.test(limits)) fail("SWAP_AND_CORE_DUMPS_MUST_BE_DISABLED");
  }
  const receipts = env.BACKUP_RECEIPT_ROOT;
  if (!receipts || !receipts.startsWith("/")) fail("RECEIPT_DIRECTORY_REQUIRED");
  await privateWorkRoot(receipts);
  await assertRepository(env, repository);
  let result;
  if (mode === "snapshot") {
    if (!flags.includes("--apply")) fail("EXPLICIT_BACKUP_APPLY_REQUIRED");
    client = sourceClient(env, source); stage = await collect(client, source, workRoot, repository.instanceId);
    result = await createSnapshot(env, repository, source, stage, workRoot);
    result.peakMemoryBytes = Number((await readFile("/sys/fs/cgroup/memory.peak", "utf8")).trim());
    if (!Number.isSafeInteger(result.peakMemoryBytes) || result.peakMemoryBytes < 1) fail("PEAK_MEMORY_UNVERIFIED");
    await writeReceipt(receipts, "latest.json", result);
  } else if (mode === "verify" || mode === "recover") {
    if (mode === "recover" && (!flags.includes("--offline") || !flags.includes("--apply"))) fail("OFFLINE_RESTORE_APPLY_REQUIRED");
    result = { ok: true, ...await verifySnapshot(env, repository, source.fingerprint, workRoot, flags[0], mode === "recover" ? directory => recoverFiles(directory, env, source, repository.bucket) : undefined) };
  } else {
    const receipt = JSON.parse(await readFile(join(receipts, "latest.json"), "utf8"));
    if (mode === "retention-scheduled") {
      if (!flags.includes("--apply")) fail("EXPLICIT_RETENTION_APPLY_REQUIRED");
      if (env.BACKUP_RETENTION_APPROVED !== "true") result = { ok: true, scheduledRetentionEnabled: false };
      else {
        const plan = retentionPlan(await snapshots(env), repository, source.fingerprint, receipt);
        result = { ...await applyRetention(env, repository, source, receipt, plan, plan.hash), scheduledRetentionEnabled: true };
      }
    } else if (mode === "retention-plan") {
      result = retentionPlan(await snapshots(env), repository, source.fingerprint, receipt);
      await writeReceipt(receipts, "retention-plan.json", result);
    } else {
      if (!flags.includes("--apply")) fail("EXPLICIT_RETENTION_APPLY_REQUIRED");
      const hash = flags.find(flag => flag.startsWith("--plan-hash="))?.slice(12);
      const plan = JSON.parse(await readFile(join(receipts, "retention-plan.json"), "utf8"));
      result = await applyRetention(env, repository, source, receipt, plan, hash);
    }
  }
  console.log(JSON.stringify({ mode, ...result }));
  }
} catch (error) {
  console.error(JSON.stringify({ mode, ok: false, code: error instanceof BackupError ? error.backupCode : "BACKUP_FAILED" })); process.exitCode = 1;
} finally {
  client?.destroy();
  if (stage) await rm(ownedChild(workRoot, stage.directory), { recursive: true, force: true });
}
