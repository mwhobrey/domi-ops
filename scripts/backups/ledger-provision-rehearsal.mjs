import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import postgres from "postgres";

const root = await realpath(fileURLToPath(new URL("../..", import.meta.url)));
const run = randomBytes(8).toString("hex"), name = `domi-ledger-qa-${run}`, database = `qa_control_${run}`, adminRole = `qa_admin_${run}`;
const directory = join(root, ".qa", "ledger-provision", run), instance = randomUUID();
await mkdir(directory, { recursive: true });
const passwords = Object.fromEntries(["root", "admin", "reader", "operator"].map(key => [key, randomBytes(32).toString("hex")]));
const envPath = join(directory, "fixture.env");
await writeFile(envPath, `POSTGRES_PASSWORD=${passwords.root}\nDELETION_LEDGER_INSTANCE_ID=${instance}\nLEDGER_READER_PASSWORD=${passwords.reader}\nLEDGER_OPERATOR_PASSWORD=${passwords.operator}\n`, { mode: 0o600 });
const receipt = { run, productionTouched: false, checks: {}, cleanup: {} }; let attempted = false;
const clients = [];
function docker(label, args, input, allowFailure = false) {
  const result = spawnSync("docker", args, { input, encoding: "utf8", windowsHide: true, maxBuffer: 1048576 });
  if (result.status !== 0 && !allowFailure) throw new Error(`${label} failed (exit ${result.status})`);
  return result;
}
function owned() {
  const result = JSON.parse(docker("Inspect fixture", ["inspect", name]).stdout)[0];
  if (result.Config.Labels?.["domi.ledger.qa"] !== run) throw new Error("Fixture ownership mismatch");
  return result;
}
async function refuses(operation) { try { await operation(); return false; } catch { return true; } }
const context = JSON.parse(docker("Docker context", ["context", "inspect"]).stdout)[0];
if (!/^(npipe|unix):/.test(context.Endpoints?.docker?.Host ?? "") || process.env.DOCKER_HOST) throw new Error("Local Docker context required");
try {
  attempted = true;
  docker("Start fixture control cluster", ["run", "-d", "--name", name, "--label", `domi.ledger.qa=${run}`, "--env-file", envPath, "--memory=512m", "--tmpfs", "/var/lib/postgresql:rw,size=256m", "-p", "127.0.0.1::5432",
    "--mount", `type=bind,src=${join(root, "deploy")},dst=/setup,readonly`, "--health-cmd", "pg_isready -U postgres", "--health-interval=1s", "--health-retries=30", "postgres:18-alpine"]);
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) { if (owned().State.Health?.Status === "healthy") { ready = true; break; } await new Promise(resolve => setTimeout(resolve, 500)); }
  if (!ready) throw new Error("Fixture control cluster not ready");
  docker("Create non-superuser control owner", ["exec", "-i", name, "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1"], `create role ${adminRole} login createrole password '${passwords.admin}'; create database ${database} owner ${adminRole};`);
  const setupArgs = ["exec", name, "psql", "-X", "-U", adminRole, "-d", database, "-f", "/setup/backup/provision-ledger-roles.sql"];
  docker("Provision limited control logins", setupArgs);
  const port = owned().NetworkSettings.Ports["5432/tcp"][0].HostPort;
  const connect = (role, password) => { const client = postgres(`postgresql://${role}:${password}@127.0.0.1:${port}/${database}`, { max: 1 }); clients.push(client); return client; };
  const admin = connect(adminRole, passwords.admin), reader = connect("domi_ledger_api", passwords.reader), operator = connect("domi_ledger_operator", passwords.operator);
  receipt.checks.managedStyleNonSuperuserProvisioning = (await admin`select rolsuper from pg_roles where rolname=current_user`)[0].rolsuper === false;
  receipt.checks.readerStartsReadOnly = (await reader`show transaction_read_only`)[0].transaction_read_only === "on";
  receipt.checks.readerInstallationIdentity = (await reader`select instance_id from domi_deletion_ledger.instances`)[0].instance_id === instance;
  await reader`set default_transaction_read_only=off`;
  receipt.checks.readerCannotWriteEvenAfterReadOnlyDisabled = await refuses(() => reader`insert into domi_deletion_ledger.tombstones(instance_id,household_id,case_digest) values(${instance},${randomUUID()},${"a".repeat(64)})`);
  receipt.checks.readerCannotAssumeWriter = await refuses(() => reader`set role domi_ledger_writer`);
  await operator`insert into domi_deletion_ledger.tombstones(instance_id,household_id,case_digest) values(${instance},${randomUUID()},${"a".repeat(64)})`;
  receipt.checks.operatorCanAppend = (await reader`select count(*) from domi_deletion_ledger.tombstones`)[0].count === "1";
  receipt.checks.operatorCannotRewriteOrErase = await refuses(() => operator`update domi_deletion_ledger.tombstones set case_digest=${"b".repeat(64)}`) && await refuses(() => operator`delete from domi_deletion_ledger.tombstones`) && await refuses(() => operator`truncate domi_deletion_ledger.tombstones`);
  receipt.checks.rerunRefusesCredentialRotation = docker("Refuse existing logins", setupArgs, undefined, true).status !== 0;
  receipt.checks.existingCredentialsRemainUsable = (await reader`select count(*) from domi_deletion_ledger.tombstones`)[0].count === "1";
  if (Object.values(receipt.checks).some(value => value !== true)) throw new Error("Control provisioning safety check failed");
  receipt.result = "Fresh control provisioning and least-privilege logins verified locally; no production provisioning.";
} catch (error) { receipt.error = error.message; process.exitCode = 1; }
finally {
  for (const client of clients) await client.end({ timeout: 3 });
  if (attempted) try { owned(); docker("Remove owned control fixture", ["rm", "-f", "-v", name]); receipt.cleanup[name] = true; } catch { receipt.cleanup[name] = false; process.exitCode = 1; }
  receipt.finishedAt = new Date().toISOString(); await writeFile(join(directory, "receipt.json"), JSON.stringify(receipt, null, 2));
}
console.log(JSON.stringify({ ...receipt, receipt: join(directory, "receipt.json") }, null, 2));
