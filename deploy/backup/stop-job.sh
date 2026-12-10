#!/usr/bin/env bash
set -euo pipefail
[[ "${INVOCATION_ID:-}" =~ ^[a-f0-9]{32}$ ]] || exit 1
owner="$(docker inspect --format '{{index .Config.Labels "domi.backup.invocation"}}' domi-ops-file-backup 2>/dev/null)" || exit 0
[[ "$owner" == "$INVOCATION_ID" ]] || exit 0
docker stop --time 10 domi-ops-file-backup >/dev/null
