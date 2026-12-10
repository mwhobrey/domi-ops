import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../..", import.meta.url));
const bashImage = "bash:5.2@sha256:701e19c30ead64b732afc16b62d291b0e45bf5d357e526f9e552a8c90bb72d57";
const invocation = "a".repeat(32);
const context = spawnSync("docker", ["context", "inspect"], { encoding: "utf8", windowsHide: true });
if (context.status !== 0 || !/^(npipe|unix):/.test(JSON.parse(context.stdout)[0].Endpoints?.docker?.Host ?? "") || process.env.DOCKER_HOST) throw new Error("Operator tests require local Docker");
const setup = `
set -eu
mkdir -p /mock /record /etc/domi-ops-backup /var/lib/domi-ops-backup/receipts /prepared
printf 'SYNTHETIC_SECRET=never-print-this\\n' > /etc/domi-ops-backup/backup.env
printf 'synthetic-password-for-operator-tests' > /etc/domi-ops-backup/restic-password
printf 'sha256:${"a".repeat(64)}\\n' > /etc/domi-ops-backup/image
chmod 700 /etc/domi-ops-backup /var/lib/domi-ops-backup /var/lib/domi-ops-backup/receipts /prepared
chmod 600 /etc/domi-ops-backup/*
cp /etc/domi-ops-backup/* /prepared/
cat > /mock/docker <<'STUB'
#!/bin/sh
case "$1" in
 image) exit 0;;
 inspect) printf '%s\\n' "\${TEST_OWNER:-$INVOCATION_ID}"; exit 0;;
 stop) echo stop >> /record/actions; exit 0;;
esac
case "$*" in
 *' signal start') echo signal-start >> /record/actions; [ "\${TEST_MONITOR_FAIL:-false}" != true ];;
 *' signal success') echo signal-success >> /record/actions; [ "\${TEST_MONITOR_FAIL:-false}" != true ];;
 *' signal failure') echo signal-failure >> /record/actions; [ "\${TEST_MONITOR_FAIL:-false}" != true ];;
 *' snapshot --apply') echo snapshot >> /record/actions; [ "\${TEST_SNAPSHOT_FAIL:-false}" != true ];;
 *' retention-scheduled --apply') echo retention >> /record/actions;;
 *' configuration-check') echo '{"ok":true}';;
 *) exit 99;;
esac
STUB
cat > /mock/awk <<'STUB'
#!/bin/sh
printf '%s\\n' "\${TEST_AVAILABLE_KIB:-1048576}"
STUB
cat > /mock/systemctl <<'STUB'
#!/bin/sh
echo "systemctl:$*" >> /record/actions
STUB
chmod 755 /mock/*
export PATH="/mock:$PATH" INVOCATION_ID=${invocation}
`;
function run(body, overrides = {}) {
  const name = `domi-backup-operator-qa-${randomBytes(8).toString("hex")}`;
  const args = ["run", "--rm", "--name", name, "--label", `domi.operator.qa=${name}`, "--memory=128m", "--mount", `type=bind,src=${join(root, "deploy", "backup")},dst=/scripts,readonly`];
  for (const [key, value] of Object.entries(overrides)) args.push("--env", `${key}=${value}`);
  args.push(bashImage, "bash", "-c", setup + body);
  try {
    const result = spawnSync("docker", args, { encoding: "utf8", windowsHide: true, timeout: 30000, maxBuffer: 1048576 });
    assert.ok(!result.stdout.includes("never-print-this") && !result.stderr.includes("never-print-this"));
    assert.equal(result.status, 0, `Isolated operator fixture failed: ${result.stderr}`);
    return result.stdout.trim().split("\n").filter(Boolean);
  } finally {
    const inspect = spawnSync("docker", ["inspect", name], { encoding: "utf8", windowsHide: true });
    if (inspect.status === 0) {
      assert.equal(JSON.parse(inspect.stdout)[0].Config.Labels["domi.operator.qa"], name);
      spawnSync("docker", ["rm", "-f", "-v", name], { windowsHide: true });
    }
  }
}
test("successful job verifies the backup and retention before reporting success", () => {
  assert.deepEqual(run("bash /scripts/run-job.sh; cat /record/actions"), ["signal-start", "snapshot", "retention", "signal-success"]);
});
test("monitor failure cannot suppress the backup or masquerade as a healthy job", () => {
  assert.deepEqual(run("set +e; bash /scripts/run-job.sh; result=$?; set -e; test $result -eq 78; grep -q '^RestartPreventExitStatus=78$' /scripts/domi-ops-file-backup.service; cat /record/actions", { TEST_MONITOR_FAIL: "true" }), ["signal-start", "snapshot", "retention", "signal-success", "signal-failure"]);
});
test("backup failure reports failure and never invokes retention", () => {
  assert.deepEqual(run("set +e; bash /scripts/run-job.sh; result=$?; set -e; test $result -ne 0; cat /record/actions", { TEST_SNAPSHOT_FAIL: "true" }), ["signal-start", "snapshot", "signal-failure"]);
});
test("low memory defers the backup instead of competing with the application", () => {
  assert.deepEqual(run("set +e; bash /scripts/run-job.sh; result=$?; set -e; test $result -ne 0; cat /record/actions", { TEST_AVAILABLE_KIB: "100" }), ["signal-start", "signal-failure"]);
});
test("stop hook cannot stop a container owned by a different service invocation", () => {
  assert.deepEqual(run("bash /scripts/stop-job.sh; test ! -e /record/actions", { TEST_OWNER: "b".repeat(32) }), []);
  assert.deepEqual(run("bash /scripts/stop-job.sh; cat /record/actions"), ["stop"]);
});
test("installer refuses existing configuration rather than overwriting it", () => {
  assert.deepEqual(run("set +e; bash /scripts/install.sh /prepared --apply; result=$?; set -e; test $result -ne 0; test ! -e /record/actions"), []);
});

test("fresh installation validates secrets and installs units without enabling a timer", () => {
  assert.deepEqual(run("rmdir /var/lib/domi-ops-backup/receipts; rmdir /var/lib/domi-ops-backup; rm /etc/domi-ops-backup/*; rmdir /etc/domi-ops-backup; mkdir -p /etc/systemd/system; bash /scripts/install.sh /prepared --apply > /record/output; test -f /etc/systemd/system/domi-ops-file-backup.timer; test -x /usr/local/libexec/domi-ops-backup/run-job.sh; test $(stat -c '%a' /etc/domi-ops-backup/backup.env) = 600; cat /record/actions"), ["systemctl:daemon-reload"]);
});
test("unsafe secret permissions fail before any Docker operation", () => {
  assert.deepEqual(run("chmod 644 /etc/domi-ops-backup/backup.env; set +e; bash /scripts/run-job.sh; result=$?; set -e; test $result -ne 0; test ! -e /record/actions"), []);
});
