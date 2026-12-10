import { spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID, createCipheriv, createDecipheriv } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { S3Client, CreateBucketCommand, DeleteBucketCommand, PutBucketVersioningCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectVersionsCommand } from "@aws-sdk/client-s3";
import { assertOwnership } from "./ownership.mjs";
import { closeDb, createDb, createRestoreGuard, assertDeletedHouseholdsAbsent, recordHouseholdDeletion, replayHouseholdDeletions, deletionObjectStore } from "../../packages/db/dist/index.js";

// A negative control and manual replay exercise, never a production deletion tool.
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--state") throw new Error("Use --state <owned local hosted-QA state.json>");
const statePath = await realpath(args[1]);
const root = await realpath(resolve(dirname(statePath), "../.."));
if (statePath !== join(root, ".qa", "hosted", "state.json")) throw new Error("Not a hosted-QA state path");
const state = JSON.parse(await readFile(statePath, "utf8"));
const project = `domi-ops-qa-${createHash("sha256").update(root.toLowerCase()).digest("hex").slice(0, 10)}`;
assertOwnership(state, root, project);
function docker(label, argv, input) {
  const result = spawnSync("docker", argv, { input, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  if (result.status !== 0) {
    const reason = result.stderr.toString().match(/ERROR: ([^\r\n]+)/)?.[1]?.replace(/"[^"]*"|'[^']*'/g, "[redacted]");
    throw new Error(`${label} failed; exit ${result.status}${reason ? `: ${reason}` : ""}`);
  }
  return result.stdout;
}
const context = JSON.parse(docker("Docker context", ["context", "inspect"]).toString())[0];
if (!/^(npipe|unix):/.test(context.Endpoints?.docker?.Host ?? "") || process.env.DOCKER_HOST) throw new Error("Local Docker context required");
const container = `${project}-postgres-1`;
const inspection = JSON.parse(docker("Container ownership", ["inspect", container]).toString())[0];
if (inspection.Config.Labels?.["com.docker.compose.project"] !== project || inspection.Config.Labels?.["com.docker.compose.service"] !== "postgres" ||
    resolve(inspection.Config.Labels?.["com.docker.compose.project.working_dir"] ?? "") !== root) throw new Error("Container ownership mismatch");
const storage = JSON.parse(docker("Storage ownership", ["inspect", `${project}-minio-1`]).toString())[0];
if (storage.Config.Labels?.["com.docker.compose.project"] !== project || storage.Config.Labels?.["com.docker.compose.service"] !== "minio" ||
    resolve(storage.Config.Labels?.["com.docker.compose.project.working_dir"] ?? "") !== root) throw new Error("Storage ownership mismatch");
const gateway = JSON.parse(docker("Gateway ownership", ["inspect", `${project}-gateway-1`]).toString())[0];
const bindings = gateway.NetworkSettings?.Ports?.["9000/tcp"] ?? [];
if (gateway.Config.Labels?.["com.docker.compose.project"] !== project || gateway.Config.Labels?.["com.docker.compose.service"] !== "gateway" ||
    resolve(gateway.Config.Labels?.["com.docker.compose.project.working_dir"] ?? "") !== root ||
    !bindings.some(binding => binding.HostIp === "127.0.0.1" && binding.HostPort === String(state.ports.s3))) throw new Error("Gateway ownership or local storage port mismatch");

const run = randomBytes(8).toString("hex"), marker = `domi-retention-qa:${run}`;
const ledgerName = `domi_retention_ledger_${run}`, instanceId = randomUUID();
const readerRole = `domi_retention_reader_${run}`;
const archiveContainer = `${project}-archive-1`;
const archiveInfo = JSON.parse(docker("Control container ownership", ["inspect", archiveContainer]).toString())[0];
if (archiveInfo.Config.Labels?.["com.docker.compose.project"] !== project || archiveInfo.Config.Labels?.["com.docker.compose.service"] !== "archive" ||
    resolve(archiveInfo.Config.Labels?.["com.docker.compose.project.working_dir"] ?? "") !== root) throw new Error("Control container ownership mismatch");
const names = [`domi_retention_source_${run}`, `domi_retention_restore_${run}`];
const buckets = [`retention-source-${run}`, `retention-restore-${run}`];
const directory = join(root, ".qa", "retention-rehearsals", run);
await mkdir(join(directory, "backup"), { recursive: true });
await mkdir(join(directory, "independent-ledger"));
const client = new S3Client({ endpoint: `http://127.0.0.1:${state.ports.s3}`, region: "us-east-1", forcePathStyle: true,
  credentials: { accessKeyId: "qa-storage", secretAccessKey: state.secrets.S3_PASSWORD } });
const createdDbs = [], createdBuckets = [];
let ledgerCreationAttempted = false, readerCreationAttempted = false, ledgerDb, restoreDb, restoreStore, runtimeGuard;
const receipt = { run, syntheticOnly: true, productionTouched: false, productionGate: "BLOCKED", checks: {}, cleanup: {} };
function psql(db, query) { return docker("Fixture SQL", ["exec", "-i", container, "psql", "-X", "-U", "domi_ops", "-d", db, "-v", "ON_ERROR_STOP=1", "-At"], query).toString().trim(); }
function assertOwnedDb(db) {
  if (!createdDbs.includes(db) || !names.includes(db) || psql("domi_ops", `select shobj_description(oid,'pg_database') from pg_database where datname='${db}'`) !== marker) throw new Error("Fixture database ownership lost");
}
async function versions(bucket) {
  if (!createdBuckets.includes(bucket)) throw new Error("Fixture bucket ownership lost");
  const result = await client.send(new ListObjectVersionsCommand({ Bucket: bucket }));
  if (result.IsTruncated) throw new Error("Unexpected fixture object count");
  return [...(result.Versions ?? []), ...(result.DeleteMarkers ?? [])];
}
async function purgePrefix(bucket, prefix) {
  for (const item of await versions(bucket)) if (item.Key.startsWith(prefix)) await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: item.Key, VersionId: item.VersionId }));
}
async function readable(bucket, key) {
  try { const r = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key })); await r.Body.transformToByteArray(); return true; }
  catch (e) { if (e.$metadata?.httpStatusCode === 404) return false; throw e; }
}
const household = randomUUID(), control = randomUUID(), owner = randomUUID(), member = randomUUID(), object = randomUUID();
const key = `drive/${household}/synthetic.txt`, controlKey = `drive/${control}/synthetic.txt`;
try {
  ledgerCreationAttempted = true;
  docker("Create independent fixture control database", ["exec", "-i", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", "domi_ops", "-v", "ON_ERROR_STOP=1"], `create database ${ledgerName}; comment on database ${ledgerName} is '${marker}';`);
  const ledgerDdl = await readFile(new URL("../../deploy/deletion-ledger.sql", import.meta.url));
  docker("Initialize fixture control ledger", ["exec", "-i", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", ledgerName, "-v", "ON_ERROR_STOP=1", "-v", `instance_id=${instanceId}`], ledgerDdl);
  readerCreationAttempted = true;
  docker("Create restricted fixture reader", ["exec", "-i", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", ledgerName, "-v", "ON_ERROR_STOP=1"], `create role ${readerRole} login password '${state.secrets.APP_PASSWORD}'; comment on role ${readerRole} is '${marker}'; grant domi_ledger_reader to ${readerRole};`);
  ledgerDb = createDb(`postgresql://domi_ops:${state.secrets.ADMIN_PASSWORD}@127.0.0.1:${state.ports.archive}/${ledgerName}`);
  for (const db of names) {
    createdDbs.push(db);
    psql("domi_ops", `create database ${db}; comment on database ${db} is '${marker}';`);
    assertOwnedDb(db);
  }
  const schema = docker("Read QA schema only", ["exec", container, "pg_dump", "-U", "domi_ops", "-d", "domi_ops", "--schema-only", "--no-owner", "--no-acl"]);
  psql(names[0], schema);
  psql(names[0], `insert into households(id,name) values('${household}','Retention synthetic deleted'),('${control}','Retention synthetic control');
    insert into users(id,username) values('${owner}','retention-${run}');
    insert into household_members(id,household_id,user_id,role,name) values('${member}','${household}','${owner}','owner','Synthetic adult');
    insert into notes(household_id,title,content,visibility) values('${household}','Synthetic private note','CANARY-${run}','private');
    insert into drive_objects(id,household_id,kind,title,visibility,created_by_user_id,s3_key,byte_size) values('${object}','${household}','file','Synthetic file','private','${owner}','${key}',9);
    insert into drive_share_tokens(drive_object_id,token) values('${object}','synthetic-${run}');`);
  for (const bucket of buckets) {
    await client.send(new CreateBucketCommand({ Bucket: bucket })); createdBuckets.push(bucket);
    await client.send(new PutBucketVersioningCommand({ Bucket: bucket, VersioningConfiguration: { Status: "Enabled" } }));
  }
  for (const body of ["synthetic-v1", "synthetic-v2"]) await client.send(new PutObjectCommand({ Bucket: buckets[0], Key: key, Body: body }));
  await client.send(new PutObjectCommand({ Bucket: buckets[0], Key: controlKey, Body: "synthetic-control" }));
  const backup = docker("Synthetic full database backup", ["exec", container, "pg_dump", "-U", "domi_ops", "-d", names[0], "-Fc", "--no-owner", "--no-acl"]);
  const encryptionKey = randomBytes(32), iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(backup), cipher.final()]);
  await writeFile(join(directory, "backup", "database.enc"), encrypted);
  await writeFile(join(directory, "backup", "envelope.json"), JSON.stringify({ iv: iv.toString("hex"), tag: cipher.getAuthTag().toString("hex") }));
  await writeFile(join(directory, "independent-ledger", "rehearsal-key"), encryptionKey, { mode: 0o600 });
  const savedVersions = [];
  for (const v of await versions(buckets[0])) {
    const r = await client.send(new GetObjectCommand({ Bucket: buckets[0], Key: v.Key, VersionId: v.VersionId }));
    const bytes = Buffer.from(await r.Body.transformToByteArray()), objectIv = randomBytes(12), objectCipher = createCipheriv("aes-256-gcm", encryptionKey, objectIv);
    const filename = `object-${savedVersions.length}.enc`;
    await writeFile(join(directory, "backup", filename), Buffer.concat([objectCipher.update(bytes), objectCipher.final()]));
    savedVersions.push({ key: v.Key, filename, wasLatest: v.IsLatest, iv: objectIv.toString("hex"), tag: objectCipher.getAuthTag().toString("hex"), sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  await writeFile(join(directory, "backup", "objects.json"), JSON.stringify(savedVersions));
  await recordHouseholdDeletion(ledgerDb, instanceId, household, createHash("sha256").update(marker).digest("hex"));
  await writeFile(join(directory, "independent-ledger", "deletions.json"), JSON.stringify({ marker, deletedHouseholdIds: [household], deletedUserIds: [owner], synthetic: true }));
  assertOwnedDb(names[0]);
  psql(names[0], `delete from households where id='${household}'; delete from users where id='${owner}';`);
  await client.send(new DeleteObjectCommand({ Bucket: buckets[0], Key: key }));
  receipt.checks.deleteMarkerLeavesOldVersions = (await versions(buckets[0])).some(v => v.Key === key && !v.IsLatest);
  await purgePrefix(buckets[0], `drive/${household}/`);
  receipt.checks.liveDeletedDataAbsent = psql(names[0], `select count(*) from households where id='${household}'`) === "0" && !(await readable(buckets[0], key));
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey, iv); decipher.setAuthTag(cipher.getAuthTag());
  const restoredBytes = Buffer.concat([decipher.update(await readFile(join(directory, "backup", "database.enc"))), decipher.final()]);
  assertOwnedDb(names[1]);
  if (psql(names[1], "select count(*) from pg_tables where schemaname not in ('pg_catalog','information_schema')") !== "0") throw new Error("Restore target is not empty");
  docker("Restore synthetic pre-deletion backup", ["exec", "-i", container, "pg_restore", "-U", "domi_ops", "-d", names[1], "--no-owner", "--no-acl", "--exit-on-error"], restoredBytes);
  const restoreVersions = JSON.parse(await readFile(join(directory, "backup", "objects.json"), "utf8"));
  // S3 lists newest first; restore the current version last, rather than making old bytes current.
  restoreVersions.sort((a, b) => Number(a.wasLatest) - Number(b.wasLatest));
  for (const v of restoreVersions) {
    const objectDecipher = createDecipheriv("aes-256-gcm", encryptionKey, Buffer.from(v.iv, "hex")); objectDecipher.setAuthTag(Buffer.from(v.tag, "hex"));
    const bytes = Buffer.concat([objectDecipher.update(await readFile(join(directory, "backup", v.filename))), objectDecipher.final()]);
    if (createHash("sha256").update(bytes).digest("hex") !== v.sha256) throw new Error("File backup checksum mismatch");
    await client.send(new PutObjectCommand({ Bucket: buckets[1], Key: v.key, Body: bytes }));
  }
  for (const v of restoreVersions.filter(v => v.wasLatest)) {
    const r = await client.send(new GetObjectCommand({ Bucket: buckets[1], Key: v.key }));
    if (createHash("sha256").update(await r.Body.transformToByteArray()).digest("hex") !== v.sha256) throw new Error("Restored current file checksum mismatch");
  }
  receipt.checks.encryptedFileBackupRestoredFromDisk = savedVersions.length === 3;
  receipt.checks.currentFileVersionsAndBytesVerified = true;
  receipt.checks.unprotectedRestoreResurrectsHousehold = psql(names[1], `select count(*) from households where id='${household}'`) === "1";
  receipt.checks.unprotectedRestoreResurrectsFile = await readable(buckets[1], key);
  receipt.checks.unprotectedRestoreResurrectsShare = psql(names[1], `select count(*) from drive_share_tokens where drive_object_id='${object}'`) === "1";
  restoreDb = createDb(`postgresql://domi_ops:${state.secrets.ADMIN_PASSWORD}@127.0.0.1:${state.ports.db}/${names[1]}`);
  const storageEnv = { S3_ENDPOINT: `http://127.0.0.1:${state.ports.s3}`, S3_REGION: "us-east-1", S3_FORCE_PATH_STYLE: true, S3_BUCKET: buckets[1], S3_ACCESS_KEY: "qa-storage", S3_SECRET_KEY: state.secrets.S3_PASSWORD };
  restoreStore = deletionObjectStore(storageEnv);
  runtimeGuard = createRestoreGuard(restoreDb, { ...storageEnv, DATABASE_URL: `postgresql://domi_ops:${state.secrets.ADMIN_PASSWORD}@127.0.0.1:${state.ports.db}/${names[1]}`, RESTORE_GUARD_REQUIRED: true, DELETION_LEDGER_INSTANCE_ID: instanceId, DELETION_LEDGER_DATABASE_URL: `postgresql://${readerRole}:${state.secrets.APP_PASSWORD}@127.0.0.1:${state.ports.archive}/${ledgerName}` });
  try { await runtimeGuard.verifyNow(); receipt.checks.runtimeReaderGuardBlocksResurrection = false; }
  catch { receipt.checks.runtimeReaderGuardBlocksResurrection = true; }
  try { await assertDeletedHouseholdsAbsent(restoreDb, ledgerDb, instanceId, restoreStore); receipt.checks.realGuardBlocksRestoredData = false; }
  catch (error) { receipt.checks.realGuardBlocksRestoredData = error.message.includes("deleted household records present"); }
  await replayHouseholdDeletions(restoreDb, ledgerDb, instanceId, restoreStore);
  await assertDeletedHouseholdsAbsent(restoreDb, ledgerDb, instanceId, restoreStore);
  await runtimeGuard.verifyNow();
  runtimeGuard.assertSafe();
  receipt.checks.runtimeReaderGuardAllowsCleanRestore = true;
  receipt.checks.realIndependentLedgerReplayPassesGuard = true;
  // The older fixture ledger remains a separate manual control, not the authoritative control database.
  const ledger = JSON.parse(await readFile(join(directory, "independent-ledger", "deletions.json"), "utf8"));
  if (ledger.marker !== marker || ledger.synthetic !== true || JSON.stringify(ledger.deletedHouseholdIds) !== JSON.stringify([household]) ||
      JSON.stringify(ledger.deletedUserIds) !== JSON.stringify([owner])) throw new Error("Synthetic ledger identity mismatch");
  assertOwnedDb(names[1]);
  for (const id of ledger.deletedHouseholdIds) {
    psql(names[1], `delete from households where id='${id}';`);
    await purgePrefix(buckets[1], `drive/${id}/`);
  }
  for (const id of ledger.deletedUserIds) psql(names[1], `delete from users where id='${id}';`);
  receipt.checks.manualLedgerReplayRemovesDeletedData = psql(names[1], `select count(*) from households where id='${household}'`) === "0" &&
    psql(names[1], `select count(*) from drive_share_tokens where drive_object_id='${object}'`) === "0" && !(await readable(buckets[1], key)) && !(await versions(buckets[1])).some(v => v.Key === key);
  receipt.checks.controlHouseholdAndFileSurvive = psql(names[1], `select count(*) from households where id='${control}'`) === "1" && await readable(buckets[1], controlKey);
  if (Object.values(receipt.checks).some(v => v !== true)) throw new Error("A rehearsal control failed");
  receipt.result = "Synthetic independent ledger replay and encrypted file backup restore verified. Production provisioning, backup coverage/aging and complete privacy deletion remain BLOCKED.";
} catch (e) { receipt.error = e.message; }
finally {
  if (runtimeGuard) await runtimeGuard.close();
  restoreStore?.close();
  if (restoreDb) await closeDb(restoreDb);
  if (ledgerDb) await closeDb(ledgerDb);
  for (const bucket of createdBuckets) try { await purgePrefix(bucket, ""); await client.send(new DeleteBucketCommand({ Bucket: bucket })); receipt.cleanup[bucket] = true; } catch { receipt.cleanup[bucket] = false; }
  for (const db of createdDbs.reverse()) try {
    if (psql("domi_ops", `select count(*) from pg_database where datname='${db}'`) !== "0") {
      assertOwnedDb(db);
      psql("domi_ops", `drop database ${db};`);
    }
    receipt.cleanup[db] = true;
  } catch { receipt.cleanup[db] = false; }
  if (ledgerCreationAttempted) try {
    const row = docker("Control fixture ownership", ["exec", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", "domi_ops", "-At", "-c", `select shobj_description(oid,'pg_database') from pg_database where datname='${ledgerName}'`]).toString().trim();
    if (row !== marker) throw new Error("Control fixture ownership lost");
    docker("Drop owned fixture control database", ["exec", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", "domi_ops", "-v", "ON_ERROR_STOP=1", "-c", `drop database ${ledgerName}`]);
    receipt.cleanup[ledgerName] = true;
  } catch { receipt.cleanup[ledgerName] = false; }
  if (readerCreationAttempted) try {
    const roleMarker = docker("Fixture reader ownership", ["exec", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", "domi_ops", "-At", "-c", `select shobj_description(oid,'pg_authid') from pg_roles where rolname='${readerRole}'`]).toString().trim();
    if (roleMarker !== marker) throw new Error("Fixture reader ownership lost");
    docker("Drop owned fixture reader", ["exec", archiveContainer, "psql", "-X", "-U", "domi_ops", "-d", "domi_ops", "-v", "ON_ERROR_STOP=1", "-c", `drop role ${readerRole}`]);
    receipt.cleanup[readerRole] = true;
  } catch { receipt.cleanup[readerRole] = false; }
  client.destroy();
  receipt.finishedAtUtc = new Date().toISOString();
  await writeFile(join(directory, "receipt.json"), JSON.stringify(receipt, null, 2));
}
console.log(JSON.stringify({ receipt: join(directory, "receipt.json"), ...receipt }, null, 2));
process.exitCode = receipt.error || Object.values(receipt.cleanup).includes(false) ? 1 : 2;
