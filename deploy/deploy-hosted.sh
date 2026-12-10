#!/usr/bin/env bash
# git pull, then pull GHCR images and restart the Domi Ops Hosted Starter stack
# (split infra — DO Managed Postgres + Spaces, see deploy/HOSTED_BETA_SETUP.md).
#
# Usage (on the droplet, from ~/domi-ops):
#   deploy/deploy-hosted.sh
#   deploy/deploy-hosted.sh --migrate
#   DOMI_OPS_IMAGE_TAG=abc123 deploy/deploy-hosted.sh   # pin a specific build instead of latest
#
# --migrate applies pending DDL using DATABASE_URL_ADMIN from your *shell* (export it in
# ~/.bashrc on the droplet — do not put the admin URL in compose .env). Order: migrate →
# re-grant domi_ops_app → pending check → compose up. Never uses the restricted app
# DATABASE_URL for DDL.
#
# The droplet is a git clone (read-only deploy key, HOSTED_BETA_SETUP.md
# "Prerequisites") of this repo — plain `docker compose pull`, no image builds happen
# here. `.env` and `Caddyfile` are untracked and stay put across a `git pull`.
#
# IMPORTANT — migrations: `docker-compose.hosted-prod.yml`'s `api` service deliberately
# overrides the image's entrypoint to SKIP `migrate.js` on boot. (The image's default
# entrypoint does run it automatically — apps/api/Dockerfile — but the restricted
# `domi_ops_app` role this stack's DATABASE_URL uses, NOBYPASSRLS/no DDL grants per
# packages/db/scripts/create-hosted-app-role.mjs, crash-loops on that unconditionally,
# even with nothing pending — confirmed live 2026-08-27, see HOSTED_BETA_SETUP.md.)
# Before touching any container, this script runs a read-only pending-migrations check
# (packages/db/scripts/check-pending-migrations.mjs, using the same restricted role — it only
# needs SELECT) and ABORTS if anything's unapplied, rather than trusting a human to remember.
# If it blocks you, re-run with --migrate (after exporting DATABASE_URL_ADMIN in your shell)
# or apply migrations from another machine: DATABASE_URL="<admin>" npm run db:migrate

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

RUN_MIGRATE=0
SHOW_HELP=0
for arg in "$@"; do
  case "$arg" in
    --migrate) RUN_MIGRATE=1 ;;
    -h|--help) SHOW_HELP=1 ;;
    *)
      echo "Unknown option: $arg (try --help)" >&2
      exit 1
      ;;
  esac
done

usage() {
  cat <<'EOF'
Usage: deploy/deploy-hosted.sh [OPTIONS]

  (no flags)   git pull, pull GHCR images, pending-migration check, compose up
  --migrate    Apply pending DB migrations and re-grant domi_ops_app, then continue deploy

  Requires DATABASE_URL_ADMIN in the shell (e.g. export in ~/.bashrc) when using --migrate.
  Do not put the admin connection string in compose .env.

  -h, --help   Show this help

Environment:
  DOMI_OPS_IMAGE_TAG   GHCR tag to pull. A value set by the caller wins over .env (and an
                       existing DOMI_OPS_IMAGE_TAG= line in .env is updated to it after a
                       successful compose up); otherwise .env's value, else latest.
EOF
}

if [[ "$SHOW_HELP" -eq 1 ]]; then
  usage
  exit 0
fi

# Admin URL for --migrate: capture from the caller's shell before .env is sourced (operators
# export DATABASE_URL_ADMIN in ~/.bashrc — not stored in compose .env).
if [[ "$RUN_MIGRATE" -eq 1 ]]; then
  MIGRATE_ADMIN_URL="${DATABASE_URL_ADMIN:-}"
fi

# Image tag: capture the caller's DOMI_OPS_IMAGE_TAG (CI exports it on tag deploys) before .env is
# sourced, and restore it after. Without this, a `DOMI_OPS_IMAGE_TAG=` pin in compose .env silently
# wins over the caller — the v0.12.0 CI deploy pulled the old .env pin (fc3e1e4) instead of 0.12.0
# and skipped its migrations. Do not drop this capture/restore.
CALLER_IMAGE_TAG="${DOMI_OPS_IMAGE_TAG:-}"
if [[ -n "$CALLER_IMAGE_TAG" && ! "$CALLER_IMAGE_TAG" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]]; then
  echo "ERROR: DOMI_OPS_IMAGE_TAG '$CALLER_IMAGE_TAG' is not a valid image tag." >&2
  exit 1
fi

# git pull can change this script's own content — a plain `bash deploy-hosted.sh` invocation may
# keep executing whatever it had already buffered from the pre-pull version, silently skipping
# anything the pull just added (confirmed live 2026-08-28: a newly-added step below was skipped
# entirely on the first deploy that pulled it in). Re-exec once, immediately after the pull and
# before anything else runs, so the rest of this script always comes from the file actually on
# disk. Env the caller set survives exec, but `source .env` further down can still overwrite it —
# see CALLER_IMAGE_TAG above.
if [[ -z "${DOMI_OPS_REEXECED:-}" ]]; then
  echo "==> git pull"
  git pull --ff-only
  export DOMI_OPS_REEXECED=1
  exec bash "$REPO_ROOT/deploy/deploy-hosted.sh" "$@"
fi

COMPOSE=(
  docker compose
  -f docker-compose.hosted-prod.yml
  -f docker-compose.marketing.yml
  # demo-web is defined with `profiles: [demo]` (docker-compose.marketing.yml) — without this,
  # `up -d` silently leaves an already-running demo-web on whatever image it happened to be
  # started with, since compose only manages services whose profile is active in the current
  # invocation. Confirmed live 2026-08-31: it sat two days behind every other container across
  # several routine deploys before this was caught.
  --profile demo
)

# Image retention (WHO-464). v0.9.0's hosted deploy died pulling images with "no space left on
# device": 54 images, ~40 GB unused. Policy: keep every image a container of this stack is
# running now, plus the ones it was running before this deploy (the rollback target). Everything
# else under ghcr.io/mwhobrey/domi-ops-* goes, before the pull (to make room) and after the
# restart. The pre-pull prune keeps only what is running; the previous deploy's images are what
# it drops, because the one in use is the rollback target for this deploy.
MIN_FREE_GB="${DOMI_OPS_MIN_FREE_GB:-8}"
if [[ ! "$MIN_FREE_GB" =~ ^[1-9][0-9]{0,3}$ ]]; then
  echo "ERROR: DOMI_OPS_MIN_FREE_GB must be a whole number of GB between 1 and 9999 (got '$MIN_FREE_GB')." >&2
  exit 1
fi

stack_image_ids() {
  local cid
  while read -r cid; do
    [[ -n "$cid" ]] && docker inspect --format '{{.Image}}' "$cid" 2>/dev/null || true
  done < <("${COMPOSE[@]}" ps -a -q 2>/dev/null || true)
}

# prune_old_images <keep-ids-file>: untag and remove domi-ops GHCR images whose id is not in the
# file. Each tag is removed on its own: `docker rmi <id>` refuses an image that carries several tags.
# Never forced, so an image a container still uses survives. Failures are reported, not hidden.
prune_old_images() {
  local keep_file="$1" ref id
  while read -r ref id; do
    [[ -z "$ref" || "$ref" == *"<none>"* ]] && continue
    grep -qxF "$id" "$keep_file" && continue
    docker rmi "$ref" >/dev/null || echo "WARNING: could not remove $ref" >&2
  done < <(docker images --no-trunc --format '{{.Repository}}:{{.Tag}} {{.ID}}' --filter 'reference=ghcr.io/mwhobrey/domi-ops-*')
}

# Give every kept rollback image a tag of its own. Once `latest` moves to the new build the old one
# is untagged ("dangling"), and `docker image prune` would delete exactly the image we promise to keep.
tag_rollback_images() {
  local keep_file="$1" id
  while read -r id; do
    [[ -z "$id" ]] && continue
    # No tag means the image can go dangling after the pull and be pruned: abort before touching anything.
    docker tag "$id" "ghcr.io/mwhobrey/domi-ops-rollback:${id#sha256:}" || {
      echo "ABORTING deploy: could not tag rollback image $id. Containers were NOT touched." >&2
      return 1
    }
  done < "$keep_file"
}

check_free_disk() {
  local root free_kb
  root="$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || echo /var/lib/docker)"
  free_kb="$(df -Pk "$root" 2>/dev/null | awk 'NR==2 {print $4}')"
  [[ -z "$free_kb" ]] && { echo "WARNING: could not read free disk space for $root, skipping the check" >&2; return 0; }
  if (( free_kb < MIN_FREE_GB * 1024 * 1024 )); then
    echo "ABORTING deploy: only $(( free_kb / 1024 / 1024 )) GB free on $root, need at least ${MIN_FREE_GB} GB to pull images." >&2
    echo "         Containers were NOT touched. Free space (docker system df; docker image prune -a)," >&2
    echo "         or lower DOMI_OPS_MIN_FREE_GB if you know the pull is small." >&2
    exit 1
  fi
}

if [[ ! -f .env ]]; then
  echo "Missing .env in $REPO_ROOT — see deploy/HOSTED_BETA_SETUP.md." >&2
  exit 1
fi

if [[ "$RUN_MIGRATE" -eq 1 && -z "${MIGRATE_ADMIN_URL:-}" ]]; then
  echo "ERROR: --migrate requires DATABASE_URL_ADMIN in your shell environment." >&2
  echo "       Export the DO admin connection string (e.g. in ~/.bashrc), open a new shell or" >&2
  echo "       source ~/.bashrc, then re-run: deploy/deploy-hosted.sh --migrate" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

# Caller's tag wins over .env (see CALLER_IMAGE_TAG above); .env's value, then latest, otherwise.
if [[ -n "$CALLER_IMAGE_TAG" ]]; then
  DOMI_OPS_IMAGE_TAG="$CALLER_IMAGE_TAG"
fi
export DOMI_OPS_IMAGE_TAG="${DOMI_OPS_IMAGE_TAG:-latest}"

echo "==> Domi Ops hosted update (tag: ${DOMI_OPS_IMAGE_TAG})"

PREV_IDS="$(mktemp)"
trap 'rm -f "$PREV_IDS"' EXIT
stack_image_ids | sort -u > "$PREV_IDS"
tag_rollback_images "$PREV_IDS" || exit 1

echo "==> freeing space from old images, then checking disk"
prune_old_images "$PREV_IDS"
check_free_disk

echo "==> docker compose pull"
"${COMPOSE[@]}" pull

echo "==> checking deletion ledger when restore protection is enabled"
"${COMPOSE[@]}" run --rm -T --no-deps --entrypoint node api --input-type=module -e '
import { loadEnv } from "@domi-ops/config";
import { createDb, closeDb, createRestoreGuard } from "@domi-ops/db";
const env = loadEnv();
if (!env.RESTORE_GUARD_REQUIRED) process.exit(0);
const db = createDb(env.DATABASE_URL);
const guard = createRestoreGuard(db, env);
try { await guard.verifyNow(); } finally { await guard.close(); await closeDb(db); }
'

if [[ "$RUN_MIGRATE" -eq 1 ]]; then
  echo "==> pausing API and worker for a coordinated schema upgrade"
  "${COMPOSE[@]}" stop api worker
  echo "==> applying database migrations (admin connection)"
  "${COMPOSE[@]}" run --rm -T --no-deps \
    -e "DATABASE_URL=${MIGRATE_ADMIN_URL}" \
    --entrypoint node api \
    packages/db/dist/migrate.js

  echo "==> re-granting domi_ops_app (new tables need grants)"
  # DOMI_OPS_APP_PASSWORD comes from api's env_file (.env); DATABASE_URL is admin only here.
  "${COMPOSE[@]}" run --rm -T --no-deps \
    -e "DATABASE_URL=${MIGRATE_ADMIN_URL}" \
    --entrypoint node api \
    packages/db/scripts/create-hosted-app-role.mjs
fi

echo "==> checking for pending migrations"
# Must run on the compose network, not a bare `docker run` — DATABASE_URL can point at a
# compose-local Postgres service (hostname "postgres", the self-host default) which only
# resolves from containers actually attached to this project's network. `docker compose run`
# reuses the api service's already-correct networks/env_file instead of us re-deriving them.
# Confirmed live 2026-09-02: a bare `docker run --env-file .env` here hit
# `getaddrinfo ENOTFOUND postgres` on a self-hosted-style setup — aborted clean without
# touching containers, but every such deploy would fail here as long as this script existed.
if ! "${COMPOSE[@]}" run --rm -T --no-deps --entrypoint node api \
    packages/db/scripts/check-pending-migrations.mjs; then
  echo "" >&2
  if [[ "$RUN_MIGRATE" -eq 1 ]]; then
    echo "ABORTING deploy — API and worker remain paused. Fix the migration/grant failure before restarting." >&2
  else
    echo "ABORTING deploy — containers were NOT touched. See message above." >&2
  fi
  if [[ "$RUN_MIGRATE" -ne 1 ]]; then
    echo "Hint: on the droplet, export DATABASE_URL_ADMIN in ~/.bashrc, then re-run with:" >&2
    echo "      deploy/deploy-hosted.sh --migrate" >&2
  fi
  exit 1
fi

echo "==> docker compose up (recreate changed containers only)"
"${COMPOSE[@]}" up -d --no-build --remove-orphans

# Keep an existing .env pin in step with what is now running, so a later run without a caller tag
# does not roll hosted back to the old pin. Only rewrites an existing DOMI_OPS_IMAGE_TAG= line (never
# adds one) and leaves every other line alone. Write the replacement beside .env, copy owner and
# mode from the live file, then mv it into place so a failed write cannot truncate .env (which
# holds DB credentials and secrets). Extend the existing EXIT trap so the temp cannot linger
# and PREV_IDS is still cleaned up.
if [[ -n "$CALLER_IMAGE_TAG" ]] \
    && grep '^DOMI_OPS_IMAGE_TAG=' .env | grep -qvxF "DOMI_OPS_IMAGE_TAG=${DOMI_OPS_IMAGE_TAG}"; then
  echo "==> updating DOMI_OPS_IMAGE_TAG in .env to ${DOMI_OPS_IMAGE_TAG}"
  ENV_TMP="$(mktemp ./.env.XXXXXX)"
  trap 'rm -f "$PREV_IDS" "$ENV_TMP"' EXIT
  chown --reference=.env "$ENV_TMP"
  chmod --reference=.env "$ENV_TMP"
  awk -v tag="$DOMI_OPS_IMAGE_TAG" \
    '/^DOMI_OPS_IMAGE_TAG=/ { print "DOMI_OPS_IMAGE_TAG=" tag; next } { print }' .env > "$ENV_TMP"
  if [[ ! -s "$ENV_TMP" ]]; then
    echo "ERROR: failed to write updated .env contents" >&2
    exit 1
  fi
  mv "$ENV_TMP" .env
fi

echo "==> waiting for redis healthy"
for _ in $(seq 1 30); do
  if "${COMPOSE[@]}" exec -T redis redis-cli ping >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> app health"
if command -v curl >/dev/null 2>&1 && [[ -n "${PUBLIC_APP_URL:-}" ]]; then
  app_url="${PUBLIC_APP_URL%/}/api/healthz"
  app_json=""
  # api needs a moment to bind its listener after the container starts — redis is
  # already healthy from a prior deploy so the wait loop above exits almost instantly,
  # giving api no grace period. Retry instead of a single attempt (confirmed live
  # 2026-08-27: a bare single curl here false-positived on every clean deploy).
  for _ in $(seq 1 10); do
    app_json="$(curl -sf "$app_url" 2>/dev/null || true)"
    [[ -n "$app_json" ]] && break
    sleep 2
  done
  if [[ -n "$app_json" ]]; then
    echo "    $app_json"
  else
    echo "WARNING: curl failed for $app_url — check api/Caddy logs" >&2
  fi
fi

echo "==> marketing site"
if command -v curl >/dev/null 2>&1 && [[ -n "${PUBLIC_MARKETING_URL:-}" ]]; then
  marketing_url="${PUBLIC_MARKETING_URL%/}"
  code="$(curl -s -o /dev/null -w '%{http_code}' "$marketing_url" 2>/dev/null || echo '000')"
  echo "    $marketing_url -> HTTP $code"
  if [[ "$code" != "200" ]]; then
    echo "WARNING: marketing site not returning 200" >&2
  fi
fi

echo "==> pruning old images (keeping this deploy and the previous one for rollback)"
# Dangling layers first (every deploy re-points "latest" and orphans the last build), then any
# tagged domi-ops image that is neither running now nor was running before this deploy.
docker image prune -f
KEEP_IDS="$(mktemp)"
{ cat "$PREV_IDS"; stack_image_ids; } | sort -u > "$KEEP_IDS"
prune_old_images "$KEEP_IDS"
rm -f "$KEEP_IDS"

echo "==> container status"
"${COMPOSE[@]}" ps

echo ""
echo "Done. Smoke-test: ${PUBLIC_APP_URL:-<PUBLIC_APP_URL unset>}/login and ${PUBLIC_MARKETING_URL:-<PUBLIC_MARKETING_URL unset>}"
