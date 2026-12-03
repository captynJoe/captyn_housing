#!/usr/bin/env bash
# Deploys captyn-housing to VPS2 without risking an outage from a broken build.
#
#   1. Local gate: server + public type checks and the test suite must pass.
#   2. The commit must already be pushed to origin/main.
#   3. VPS2 pulls it, then compiles inside the *running* API container. The live
#      process keeps serving from memory while this happens.
#   4. Only if that build succeeds is the container restarted (it rebuilds on
#      start, which now cannot fail on code that just compiled), then /health is
#      polled until the API answers.
#
# If anything fails before step 4, VPS2 is left serving the previous version.
#
# Usage: scripts/deploy-vps2.sh
# Env overrides: VPS2_SSH_TARGET, VPS2_HOUSING_PATH, VPS2_HOUSING_CONTAINER,
#                HOUSING_HEALTH_URL, NODE_BIN, NODE_RUNTIME_IMAGE, DOCKER_BIN,
#                BRAND_API_CONTAINERS (other brands restarted after a deploy)

set -euo pipefail

VPS2_SSH_TARGET="${VPS2_SSH_TARGET:-joe@169.58.91.25}"
VPS2_HOUSING_PATH="${VPS2_HOUSING_PATH:-/home/joe/captyn-housing}"
VPS2_HOUSING_CONTAINER="${VPS2_HOUSING_CONTAINER:-captyn_vps2-housing_api-1}"
HOUSING_HEALTH_URL="${HOUSING_HEALTH_URL:-http://10.8.0.1:4100/health}"
NODE_BIN="${NODE_BIN:-node}"
NODE_RUNTIME_IMAGE="${NODE_RUNTIME_IMAGE:-node:22}"
DOCKER_BIN="${DOCKER_BIN:-docker}"
BRAND_API_CONTAINERS="${BRAND_API_CONTAINERS:-ruminjo-ruminjo_api-1}"

cd "$(dirname "$0")/.."

step() { printf '\n==> %s\n' "$*"; }
fail() { printf '\nDEPLOY ABORTED: %s\n' "$*" >&2; exit 1; }

if command -v "$NODE_BIN" >/dev/null 2>&1; then
  NODE_MODE="host"
  echo "Using host Node: $NODE_BIN"
elif command -v "$DOCKER_BIN" >/dev/null 2>&1; then
  NODE_MODE="docker"
  echo "Host Node was not found; using $NODE_RUNTIME_IMAGE through Docker."
else
  fail "Node.js is missing and Docker is unavailable. Install Node.js or Docker, then retry."
fi

run_node() {
  if [ "$NODE_MODE" = "host" ]; then
    "$NODE_BIN" "$@"
  else
    "$DOCKER_BIN" run --rm --network none \
      --user "$(id -u):$(id -g)" \
      -e HOME=/tmp \
      -v "$PWD":/app -w /app "$NODE_RUNTIME_IMAGE" node "$@"
  fi
}

step "Type checks and tests"
run_node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json || fail "server type check failed"
run_node node_modules/typescript/bin/tsc --noEmit -p tsconfig.public.json || fail "public type check failed"
run_node --import tsx --test tests/*.test.ts > /tmp/captyn-housing-deploy-tests.log 2>&1 \
  || { tail -30 /tmp/captyn-housing-deploy-tests.log; fail "tests failed"; }
grep -E "^# (pass|fail)" /tmp/captyn-housing-deploy-tests.log

step "Checking the committed resident bundle matches its source"
# public/resident-app is served straight from the repo, so a source change that was
# never rebuilt would ship stale. Build into a temp folder and compare, ignoring the
# ?v= tags that stamp-public-assets adds afterwards.
RESIDENT_TMP="$(mktemp -d)"
"$DOCKER_BIN" run --rm --network none \
  -v "$PWD":/app -v "$RESIDENT_TMP":/out -w /app "$NODE_RUNTIME_IMAGE" \
  sh -c 'node node_modules/vite/bin/vite.js build --config vite.resident.config.ts --outDir /out --emptyOutDir >/dev/null 2>&1; status=$?; rm -rf node_modules/.vite-temp; chown -R '"$(id -u):$(id -g)"' /out; exit $status' \
  || fail "resident bundle build failed"
normalize() { sed -E 's/\?v=[A-Za-z0-9]+/?v=/g' "$1" | sha256sum | cut -d' ' -f1; }
for asset in resident.css resident.js; do
  if [ "$(normalize "public/resident-app/assets/$asset")" != "$(normalize "$RESIDENT_TMP/assets/$asset")" ]; then
    rm -rf "$RESIDENT_TMP"
    fail "public/resident-app/assets/$asset is out of date with src/resident: run 'npm run build' and commit"
  fi
done
rm -rf "$RESIDENT_TMP"
echo "Resident bundle is up to date."

step "Checking the commit is pushed"
git fetch -q origin main
LOCAL_HEAD="$(git rev-parse HEAD)"
REMOTE_HEAD="$(git rev-parse origin/main)"
[ "$LOCAL_HEAD" = "$REMOTE_HEAD" ] || fail "local HEAD $LOCAL_HEAD is not origin/main $REMOTE_HEAD (push or pull first)"
echo "Deploying $(git log --oneline -1)"

step "Pulling on VPS2 and building inside the running container"
ssh -o BatchMode=yes "$VPS2_SSH_TARGET" bash -s -- "$VPS2_HOUSING_PATH" "$VPS2_HOUSING_CONTAINER" "$LOCAL_HEAD" <<'REMOTE' || fail "pull or build on VPS2 failed; the previous version is still running"
set -euo pipefail
repo="$1"; container="$2"; expected="$3"
cd "$repo"
# Compiled output under public/ is rebuilt by the container; it is deterministic, so
# discarding local copies before pulling loses nothing.
git checkout -- public/ 2>/dev/null || true
git fetch -q origin main
# New compiled files the container already generated would block the pull; they are
# rebuilt from source anyway, so drop untracked copies the incoming commit adds.
for added in $(git diff --name-only --diff-filter=A HEAD FETCH_HEAD -- public/); do
  if [ -f "$added" ] && ! git ls-files --error-unmatch "$added" >/dev/null 2>&1; then
    rm -f "$added"
  fi
done
git merge -q --ff-only FETCH_HEAD
[ "$(git rev-parse HEAD)" = "$expected" ] || { echo "VPS2 is at $(git rev-parse HEAD), expected $expected"; exit 1; }
if ! git diff --quiet HEAD@{1} HEAD -- package.json package-lock.json 2>/dev/null; then
  echo "Dependencies changed: npm ci"
  docker exec "$container" sh -c 'npm ci --include=dev'
fi
docker exec "$container" sh -c 'npm run prisma:generate >/dev/null && npm run build'
# The container builds as root; hand compiled files back to the repo owner so the
# next git pull can replace them.
docker exec "$container" chown -R "$(stat -c %u:%g package.json)" /app/public
REMOTE

# Other brands (deploy/<brand>) run the dist/ just built from the same checkout,
# so they restart onto it once CAPTYN Housing is healthy.
restart_other_brands() {
  for container in $BRAND_API_CONTAINERS; do
    if ssh -o BatchMode=yes "$VPS2_SSH_TARGET" "docker inspect $container >/dev/null 2>&1"; then
      ssh -o BatchMode=yes "$VPS2_SSH_TARGET" "docker restart $container" >/dev/null
      for _ in $(seq 1 30); do
        if ssh -o BatchMode=yes "$VPS2_SSH_TARGET" "docker exec $container wget -qO- -T 3 http://localhost:4100/health" >/dev/null 2>&1; then
          echo "Restarted $container"
          continue 2
        fi
        sleep 5
      done
      echo "warning: $container did not become healthy; check: ssh $VPS2_SSH_TARGET docker logs --tail 80 $container"
    fi
  done
}

step "Restarting the API"
ssh -o BatchMode=yes "$VPS2_SSH_TARGET" "docker restart $VPS2_HOUSING_CONTAINER" >/dev/null

for _ in $(seq 1 60); do
  if curl -fsS -m 5 "$HOUSING_HEALTH_URL" >/dev/null 2>&1; then
    # The restart rebuilt public/ as root again; give it back to the repo owner.
    ssh -o BatchMode=yes "$VPS2_SSH_TARGET" \
      "cd '$VPS2_HOUSING_PATH' && docker exec $VPS2_HOUSING_CONTAINER chown -R \$(stat -c %u:%g package.json) /app/public" \
      || echo "warning: could not reset ownership of public/ on VPS2"
    step "Healthy: $(curl -fsS -m 5 "$HOUSING_HEALTH_URL")"
    restart_other_brands
    exit 0
  fi
  sleep 5
done
fail "API did not become healthy within 5 minutes; check: ssh $VPS2_SSH_TARGET docker logs --tail 80 $VPS2_HOUSING_CONTAINER"
