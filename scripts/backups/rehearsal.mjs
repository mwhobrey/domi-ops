import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CreateBucketCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { digest } from "./source.mjs";

const root = await realpath(fileURLToPath(new URL("../..", import.meta.url)));
const run = randomBytes(8).toString("hex"), project = `domi-backup-qa-${run}`, instance = randomUUID();
const directory = join(root, ".qa", "file-backup", run), image = "domi-backup-candidate:local";
await mkdir(join(directory, "receipts"), { recursive: true }); await mkdir(join(directory, "seed"));
const sourcePassword = randomBytes(32).toString("hex"), archivePassword = randomBytes(32).toString("hex");
await writeFile(join(directory, "password"), randomBytes(32).toString("hex"), { mode: 0o600 });
await writeFile(join(directory, "wrong-password"), randomBytes(32).toString("hex"), { mode: 0o600 });
await writeFile(join(directory, "source.env"), `MINIO_ROOT_USER=qa-storage\nMINIO_ROOT_PASSWORD=${sourcePassword}\n`, { mode: 0o600 });
await writeFile(join(directory, "archive.env"), `MINIO_ROOT_USER=qa-storage\nMINIO_ROOT_PASSWORD=${archivePassword}\n`, { mode: 0o600 });
const receipt = { run, productionTouched: false, checks: {}, cleanup: {} }, containers = [];
let networkCreated = false, sourceClient, archiveClient;
function docker(label, args, allowFailure = false) {
  const result = spawnSync("docker", args, { encoding: "utf8", maxBuffer: 16777216, windowsHide: true });
  if (!allowFailure && result.status !== 0) {
    const diagnostic = result.stderr.replaceAll(sourcePassword, "[redacted]").replaceAll(archivePassword, "[redacted]").slice(-1500);
    throw new Error(`${label} failed (exit ${result.status}): ${diagnostic}`);
  }
  return result;
}
function inspectOwned(name) {
  const item = JSON.parse(docker("Inspect fixture", ["inspect", name]).stdout)[0];
  if (item.Config.Labels?.["domi.backup.qa"] !== run || !containers.includes(name)) throw new Error("Fixture ownership mismatch");
  return item;
}
const context = JSON.parse(docker("Docker context", ["context", "inspect"]).stdout)[0];
if (!/^(npipe|unix):/.test(context.Endpoints?.docker?.Host ?? "") || process.env.DOCKER_HOST) throw new Error("Local Docker context required");
const liveBucket = `qa-live-${run}`, backupBucket = `qa-backup-${run}`, restoreBucket = `qa-restore-${run}`;
const env = { NODE_ENV: "test", BACKUP_WORK_ROOT: "/work", BACKUP_RECEIPT_ROOT: "/receipts", BACKUP_INSTANCE_ID: instance,
  BACKUP_SOURCE_ENDPOINT: "http://source:9000", BACKUP_SOURCE_BUCKET: liveBucket, BACKUP_SOURCE_ACCESS_KEY: "qa-storage", BACKUP_SOURCE_SECRET_KEY: sourcePassword, BACKUP_SOURCE_PATH_STYLE: "true", BACKUP_SOURCE_FINGERPRINT: digest(`http://source:9000/${liveBucket}`),
  RESTIC_REPOSITORY: `s3:http://archive:9000/${backupBucket}/restic`, RESTIC_PASSWORD_FILE: "/fixture/password", BACKUP_REPOSITORY_ID: "0".repeat(64), AWS_ACCESS_KEY_ID: "qa-storage", AWS_SECRET_ACCESS_KEY: archivePassword, AWS_DEFAULT_REGION: "us-east-1",
  BACKUP_RESTORE_ENDPOINT: "http://source:9000", BACKUP_RESTORE_BUCKET: restoreBucket, BACKUP_RESTORE_FINGERPRINT: digest(`http://source:9000/${restoreBucket}`), BACKUP_RESTORE_ACCESS_KEY: "qa-storage", BACKUP_RESTORE_SECRET_KEY: sourcePassword, BACKUP_RESTORE_PATH_STYLE: "true" };
async function saveEnv(extra = {}) {
  const path = join(directory, `job-${randomBytes(4).toString("hex")}.env`);
  await writeFile(path, Object.entries({ ...env, ...extra }).map(([key, value]) => `${key}=${value}`).join("\n"), { mode: 0o600 });
  return path;
}
async function execute(mode, args = [], extra = {}, allowFailure = false) {
  const envPath = await saveEnv(extra);
  const command = ["run", "--rm", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--memory=512m", "--memory-swap=512m", "--ulimit", "core=0", "--cpus=1", "--pids-limit=128", "--network", project,
    "--env-file", envPath, "--tmpfs", "/work:rw,nosuid,nodev,noexec,size=384m,mode=0700",
    "--tmpfs", "/tmp:rw,nosuid,nodev,noexec,size=64m,mode=0700",
    "--mount", `type=bind,src=${directory},dst=/fixture,readonly`, "--mount", `type=bind,src=${join(directory, "receipts")},dst=/receipts`];
  if (mode === "restic") command.push("--entrypoint", "restic");
  if (mode === "node") command.push("--entrypoint", "node");
  command.push(image, ...(mode === "restic" ? ["--no-cache", "--pack-size", "8", "-o", "s3.connections=2"] : []), ...args);
  return docker(`Fixture ${mode}`, command, allowFailure);
}
try {
  docker("Build candidate backup image", ["build", "-f", "deploy/backup/Dockerfile", "-t", image, root]);
  docker("Build pinned-source storage fixture", ["build", "-f", "deploy/backup/MinioQA.Dockerfile", "-t", "domi-backup-minio-qa:local", root]);
  // Match production root-owned 0600 secrets without granting the job DAC override
  // or making fixture passwords readable to other users on a Linux CI runner.
  docker("Prepare owned fixture permissions", ["run", "--rm", "--network", "none", "--read-only", "--cap-drop", "ALL", "--cap-add", "CHOWN", "--memory=128m",
    "--mount", `type=bind,src=${directory},dst=/fixture`, "--entrypoint", "node", image, "-e",
    "const fs=require('node:fs');for(const file of ['password','wrong-password','receipts']){const p='/fixture/'+file;if(fs.lstatSync(p).isSymbolicLink())throw new Error('Unsafe fixture');fs.chownSync(p,0,0);fs.chmodSync(p,file==='receipts'?0o700:0o600);}"]);
  docker("Create fixture network", ["network", "create", "--label", `domi.backup.qa=${run}`, project]); networkCreated = true;
  for (const kind of ["source", "archive"]) {
    const name = `${project}-${kind}`; containers.push(name);
    docker("Start fixture object store", ["run", "-d", "--name", name, "--label", `domi.backup.qa=${run}`, "--memory=768m", "--network", project, "--network-alias", kind,
      "-p", "127.0.0.1::9000", "--tmpfs", "/data:rw,size=512m", "--env-file", join(directory, `${kind}.env`), "--health-cmd", "wget -q -O /dev/null http://localhost:9000/minio/health/ready", "--health-interval=1s", "--health-retries=30",
      "domi-backup-minio-qa:local", "server", "/data"]);
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) { if (inspectOwned(name).State.Health?.Status === "healthy") { ready = true; break; } await new Promise(resolve => setTimeout(resolve, 500)); }
    if (!ready) throw new Error("Fixture storage not ready");
  }
  const monitorName = `${project}-monitor`; containers.push(monitorName);
  docker("Start private fixture monitor", ["run", "-d", "--name", monitorName, "--label", `domi.backup.qa=${run}`, "--memory=128m", "--network", project, "--network-alias", "monitor", "--entrypoint", "node", image, "-e",
    "const http=require('node:http'),counts={};http.createServer((req,res)=>{if(req.url==='/status')return res.end(JSON.stringify(counts));if(req.url==='/denied'){res.statusCode=503;return res.end('unavailable');}counts[req.url]=(counts[req.url]||0)+1;res.end('ok');}).listen(8080,'0.0.0.0');"]);
  for (const stage of ["START", "SUCCESS", "FAILURE"]) env[`BACKUP_MONITOR_${stage}_URL`] = `http://monitor:8080/${stage.toLowerCase()}`;
  for (const stage of ["start", "success", "failure"]) await execute("signal", ["signal", stage]);
  const monitorCounts = JSON.parse(docker("Inspect synthetic monitor signals", ["exec", monitorName, "node", "-e", "fetch('http://localhost:8080/status').then(r=>r.text()).then(console.log)"]).stdout);
  receipt.checks.independentMonitorReceivesOnlyStageSignals = ["/start", "/success", "/failure"].every(stage => monitorCounts[stage] === 1) && Object.keys(monitorCounts).length === 3;
  receipt.checks.monitorFailureIsNotReportedAsSuccess = (await execute("signal", ["signal", "failure"], { BACKUP_MONITOR_FAILURE_URL: "http://monitor:8080/denied" }, true)).status !== 0;
  const clientFor = (kind, password) => new S3Client({ endpoint: `http://127.0.0.1:${inspectOwned(`${project}-${kind}`).NetworkSettings.Ports["9000/tcp"][0].HostPort}`, region: "us-east-1", forcePathStyle: true, credentials: { accessKeyId: "qa-storage", secretAccessKey: password } });
  sourceClient = clientFor("source", sourcePassword); archiveClient = clientFor("archive", archivePassword);
  for (const bucket of [liveBucket, restoreBucket]) await sourceClient.send(new CreateBucketCommand({ Bucket: bucket }));
  await archiveClient.send(new CreateBucketCommand({ Bucket: backupBucket }));
  const memoryPolicy = JSON.parse((await execute("node", ["-e", "const fs=require('node:fs');console.log(JSON.stringify({swap:fs.readFileSync('/sys/fs/cgroup/memory.swap.max','utf8').trim(),core:/Max core file size\\s+0\\s+0\\s+bytes/.test(fs.readFileSync('/proc/self/limits','utf8')),tmpfs:fs.statfsSync('/work').type===0x01021994}));"])).stdout);
  receipt.checks.memoryStagingWithoutSwapOrCoreDumps = memoryPolicy.swap === "0" && memoryPolicy.core === true && memoryPolicy.tmpfs === true;
  const deletedId = randomUUID(), controlId = randomUUID(), canary = `SYNTHETIC-SECRET-${run}`;
  const objects = [[`drive/${deletedId}/sample.pdf`, `${canary}-deleted`], [`school/${controlId}/record.txt`, `${canary}-control`]];
  const largeBytes = Number(process.env.BACKUP_QA_LARGE_BYTES ?? 0);
  if (!Number.isSafeInteger(largeBytes) || largeBytes < 0 || largeBytes > 127 * 1024 * 1024) throw new Error("Invalid synthetic payload size");
  if (largeBytes) objects.push([`drive/${controlId}/large-synthetic.bin`, randomBytes(largeBytes)]);
  for (const [key, body] of objects) await sourceClient.send(new PutObjectCommand({ Bucket: liveBucket, Key: key, Body: body, ContentType: "application/pdf" }));
  await execute("restic", ["init", "--json"]);
  env.BACKUP_REPOSITORY_ID = JSON.parse((await execute("restic", ["cat", "config"])).stdout).id;
  const backup = JSON.parse((await execute("snapshot", ["snapshot", "--apply"])).stdout);
  receipt.checks.retentionRequiresSeparateApproval = JSON.parse((await execute("retention-scheduled", ["retention-scheduled", "--apply"])).stdout).scheduledRetentionEnabled === false;
  receipt.checks.encryptedSnapshotAndReadback = backup.ok && backup.objects === objects.length;
  receipt.payloadBytes = backup.bytes;
  receipt.peakMemoryBytes = backup.peakMemoryBytes;
  receipt.checks.productionContainerMemoryLimitVerified = Number.isSafeInteger(backup.peakMemoryBytes) && backup.peakMemoryBytes > 0 && backup.peakMemoryBytes <= 512 * 1024 * 1024;
  receipt.snapshotId = backup.snapshotId;
  const wrongIdentity = await execute("verify", ["verify", backup.snapshotId], { BACKUP_REPOSITORY_ID: "f".repeat(64) }, true);
  receipt.checks.wrongRepositoryRefused = wrongIdentity.status !== 0;
  const wrongPassword = await execute("verify", ["verify", backup.snapshotId], { RESTIC_PASSWORD_FILE: "/fixture/wrong-password" }, true);
  receipt.checks.wrongPasswordRefused = wrongPassword.status !== 0;
  const recovered = JSON.parse((await execute("recover", ["recover", backup.snapshotId, "--offline", "--apply"])).stdout);
  receipt.checks.quarantinedRecoveryRequiresLedger = recovered.restoredObjects === objects.length && recovered.trafficMayStart === false && recovered.requiresDeletionLedgerReplay === true;
  for (const [key, body] of objects) { const object = await sourceClient.send(new GetObjectCommand({ Bucket: restoreBucket, Key: key })); if (digest(await object.Body.transformToByteArray()) !== digest(body)) throw new Error("Recovered bytes mismatch"); }
  receipt.checks.remoteRestoredBytesMatch = true;
  receipt.checks.nonemptyRestoreRefused = (await execute("recover", ["recover", backup.snapshotId, "--offline", "--apply"], {}, true)).status !== 0;
  const encryptedObjects = await archiveClient.send(new ListObjectsV2Command({ Bucket: backupBucket }));
  for (const item of encryptedObjects.Contents ?? []) { const object = await archiveClient.send(new GetObjectCommand({ Bucket: backupBucket, Key: item.Key })); if (Buffer.from(await object.Body.transformToByteArray()).includes(Buffer.from(canary))) throw new Error("Plaintext leaked to backup repository"); }
  receipt.checks.repositoryContainsNoPlaintextCanary = true;
  const expiredBody = `synthetic-expired-only-${run}`;
  await writeFile(join(directory, "seed", "synthetic.txt"), expiredBody);
  const oldTime = new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 19).replace("T", " ");
  const expiredOutput = (await execute("restic", ["backup", "/fixture/seed", "--json", "--time", oldTime, "--host", instance, "--tag", "domi-files-v1", "--tag", `source:${env.BACKUP_SOURCE_FINGERPRINT}`])).stdout;
  const expired = expiredOutput.trim().split("\n").map(line => JSON.parse(line)).findLast(row => row.message_type === "summary").snapshot_id;
  receipt.checks.expiredUniqueBlobReadableBeforePrune = (await execute("restic", ["cat", "blob", digest(expiredBody)])).stdout === expiredBody;
  await writeFile(join(directory, "seed", "synthetic.txt"), `synthetic-unrelated-control-${run}`);
  const unrelatedOutput = (await execute("restic", ["backup", "/fixture/seed", "--json", "--time", oldTime, "--host", "unrelated", "--tag", "unrelated"])).stdout;
  const unrelated = unrelatedOutput.trim().split("\n").map(line => JSON.parse(line)).findLast(row => row.message_type === "summary").snapshot_id;
  const plan = JSON.parse((await execute("retention-plan", ["retention-plan"])).stdout);
  receipt.checks.retentionSelectsOnlyExpiredManagedSnapshot = JSON.stringify(plan.candidates) === JSON.stringify([expired]);
  receipt.checks.unconfirmedRetentionRefused = (await execute("retention-apply", ["retention-apply", "--apply", `--plan-hash=${"0".repeat(64)}`], {}, true)).status !== 0;
  const pruned = JSON.parse((await execute("retention-apply", ["retention-apply", "--apply", `--plan-hash=${plan.hash}`])).stdout);
  const remaining = JSON.parse((await execute("restic", ["snapshots", "--json"])).stdout);
  receipt.checks.expiredSnapshotPrunedControlsPreserved = pruned.removedSnapshots === 1 && !remaining.some(row => row.id === expired) && remaining.some(row => row.id === unrelated) && remaining.some(row => row.id === backup.snapshotId);
  receipt.checks.expiredUniqueBlobUnavailableAfterPrune = (await execute("restic", ["cat", "blob", digest(expiredBody)], {}, true)).status !== 0;
  // Reproduce a crash after forget. A subsequent run has no expired snapshots
  // to select, but must still remove the orphaned unique content.
  const orphanBody = `synthetic-interrupted-prune-${run}`;
  await writeFile(join(directory, "seed", "synthetic.txt"), orphanBody);
  const interruptedOutput = (await execute("restic", ["backup", "/fixture/seed", "--json", "--time", oldTime, "--host", instance, "--tag", "domi-files-v1", "--tag", `source:${env.BACKUP_SOURCE_FINGERPRINT}`])).stdout;
  const interruptedId = interruptedOutput.trim().split("\n").map(line => JSON.parse(line)).findLast(row => row.message_type === "summary").snapshot_id;
  await execute("restic", ["forget", interruptedId]);
  if ((await execute("restic", ["cat", "blob", digest(orphanBody)])).stdout !== orphanBody) throw new Error("Interrupted-prune control missing");
  const retryPlan = JSON.parse((await execute("retention-plan", ["retention-plan"])).stdout);
  if (retryPlan.candidates.length !== 0) throw new Error("Interrupted-prune plan unexpectedly selects snapshots");
  await execute("retention-apply", ["retention-apply", "--apply", `--plan-hash=${retryPlan.hash}`]);
  receipt.checks.interruptedPruneFinishesOnRetry = (await execute("restic", ["cat", "blob", digest(orphanBody)], {}, true)).status !== 0;
  await execute("verify", ["verify", backup.snapshotId]); receipt.checks.retainedBackupRestoresAfterPrune = true;
  if (Object.values(receipt.checks).some(value => value !== true)) throw new Error("Backup rehearsal control failed");
  receipt.result = "Synthetic backup/restore/retention verified; production deployment and aging remain unverified.";
} catch (error) { receipt.error = error.message; process.exitCode = 1; }
finally {
  sourceClient?.destroy(); archiveClient?.destroy();
  for (const name of containers.reverse()) try { inspectOwned(name); docker("Remove owned fixture", ["rm", "-f", "-v", name]); receipt.cleanup[name] = true; } catch { receipt.cleanup[name] = false; }
  if (networkCreated) try { const network = JSON.parse(docker("Inspect fixture network", ["network", "inspect", project]).stdout)[0]; if (network.Labels?.["domi.backup.qa"] !== run) throw new Error("Network ownership lost"); docker("Remove fixture network", ["network", "rm", project]); receipt.cleanup[project] = true; } catch { receipt.cleanup[project] = false; }
  if (Object.values(receipt.cleanup).includes(false)) process.exitCode = 1;
  receipt.finishedAt = new Date().toISOString(); await writeFile(join(directory, "receipt.json"), JSON.stringify(receipt, null, 2));
}
console.log(JSON.stringify({ ...receipt, receipt: join(directory, "receipt.json") }, null, 2));
