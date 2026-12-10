#!/usr/bin/env bash
set -euo pipefail
[[ "$EUID" == 0 && "$#" == 2 && "$2" == --apply ]] || { echo 'Usage (root): install.sh <private-prepared-config-directory> --apply' >&2; exit 1; }
[[ "$1" == /* && ! -L "$1" ]] || { echo 'Absolute non-symlink prepared directory required' >&2; exit 1; }
INPUT="$(realpath "$1")"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
[[ -d "$INPUT" && ! -L "$INPUT" && "$(stat -c '%u:%a' "$INPUT")" == 0:700 ]] || { echo 'Private root-owned input directory required' >&2; exit 1; }
for file in backup.env restic-password image; do
  [[ -f "$INPUT/$file" && ! -L "$INPUT/$file" && "$(stat -c '%u:%a' "$INPUT/$file")" == 0:600 ]] || { echo 'Private prepared backup configuration required' >&2; exit 1; }
done
IFS= read -r image < "$INPUT/image"
[[ "$image" =~ ^sha256:[a-f0-9]{64}$ ]] || { echo 'Immutable local backup image ID required' >&2; exit 1; }
docker image inspect "$image" >/dev/null
for target in /etc/domi-ops-backup /var/lib/domi-ops-backup /usr/local/libexec/domi-ops-backup /etc/systemd/system/domi-ops-file-backup.service /etc/systemd/system/domi-ops-file-backup.timer; do
  [[ ! -e "$target" && ! -L "$target" ]] || { echo 'Existing backup installation found; refusing to overwrite it' >&2; exit 1; }
done
docker run --rm --read-only --cap-drop ALL --security-opt no-new-privileges --memory=512m --memory-swap=512m --ulimit core=0 \
  --env-file "$INPUT/backup.env" --env NODE_ENV=production \
  --mount "type=bind,src=$INPUT/restic-password,dst=/run/secrets/restic-password,readonly" \
  "$image" configuration-check
install -d -m 0700 /etc/domi-ops-backup /var/lib/domi-ops-backup /var/lib/domi-ops-backup/receipts /usr/local/libexec/domi-ops-backup
for file in backup.env restic-password image; do install -m 0600 "$INPUT/$file" "/etc/domi-ops-backup/$file"; done
install -m 0700 "$SCRIPT_DIR/run-job.sh" "$SCRIPT_DIR/stop-job.sh" /usr/local/libexec/domi-ops-backup/
install -m 0644 "$SCRIPT_DIR/domi-ops-file-backup.service" "$SCRIPT_DIR/domi-ops-file-backup.timer" /etc/systemd/system/
systemctl daemon-reload
echo 'Backup units installed but NOT enabled. Run and verify the initial job, recovery, retention and monitor receipts before enabling the timer.'
