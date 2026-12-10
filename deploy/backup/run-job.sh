#!/usr/bin/env bash
set -euo pipefail

CONFIG=/etc/domi-ops-backup
STATE=/var/lib/domi-ops-backup
[[ "${INVOCATION_ID:-}" =~ ^[a-f0-9]{32}$ ]] || { echo 'Run backups through the installed systemd service' >&2; exit 1; }
for directory in "$CONFIG" "$STATE" "$STATE/receipts"; do
  [[ -d "$directory" && ! -L "$directory" && "$(stat -c '%u:%a' "$directory")" == 0:700 ]] || { echo 'Private root-owned backup directories required' >&2; exit 1; }
done
for file in "$CONFIG/backup.env" "$CONFIG/restic-password" "$CONFIG/image"; do
  [[ -f "$file" && ! -L "$file" && "$(stat -c '%u:%a' "$file")" == 0:600 ]] || { echo 'Backup configuration missing or unsafe' >&2; exit 1; }
done
IFS= read -r BACKUP_IMAGE < "$CONFIG/image"
[[ "$BACKUP_IMAGE" =~ ^sha256:[a-f0-9]{64}$ ]] || { echo 'Pinned local backup image required' >&2; exit 1; }
docker image inspect "$BACKUP_IMAGE" >/dev/null
[[ -d "$STATE/receipts" && ! -L "$STATE/receipts" ]] || { echo 'Private receipt directory required' >&2; exit 1; }

run_backup() {
  docker run --rm --name domi-ops-file-backup --label "domi.backup.invocation=$INVOCATION_ID" --read-only --cap-drop ALL \
    --security-opt no-new-privileges --memory=512m --memory-swap=512m --ulimit core=0 --cpus=1 --pids-limit=128 \
    --env-file "$CONFIG/backup.env" --env NODE_ENV=production \
    --tmpfs /work:rw,nosuid,nodev,noexec,size=384m,mode=0700 \
    --tmpfs /tmp:rw,nosuid,nodev,noexec,size=64m,mode=0700 \
    --mount "type=bind,src=$CONFIG/restic-password,dst=/run/secrets/restic-password,readonly" \
    --mount "type=bind,src=$STATE/receipts,dst=/receipts" \
    "$BACKUP_IMAGE" "$@"
}

# A monitor failure must not prevent creation of a recoverable copy.
monitor_failed=0
run_backup signal start || monitor_failed=1
backup_available_kib="$(awk '/^MemAvailable:/ {print $2}' /proc/meminfo)"
if [[ ! "$backup_available_kib" =~ ^[0-9]+$ ]] || (( backup_available_kib < 786432 )); then
  run_backup signal failure || true
  echo 'Insufficient host memory headroom; backup deferred without touching application data' >&2
  exit 1
fi
if run_backup snapshot --apply && run_backup retention-scheduled --apply; then
  run_backup signal success || monitor_failed=1
  if [[ "$monitor_failed" != 0 ]]; then
    run_backup signal failure || true
    echo 'Backup completed but independent monitoring failed; automatic backup retry suppressed' >&2
    exit 78
  fi
else
  run_backup signal failure || true
  echo 'Backup or retention verification failed; inspect metadata-only job output' >&2
  exit 1
fi
