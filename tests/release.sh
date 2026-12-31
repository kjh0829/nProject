#!/usr/bin/env bash
set -euo pipefail
if [[ $# == 0 ]]; then
 bash "$0" guest
 bash "$0" members
 exit
fi
export OPS_TARGET="$1"
case "$OPS_TARGET" in
 guest) branch=master entry=main service=alchankki ;;
 members) branch=cloud/runway-pop entry=live-members service=runway-members ;;
 *) exit 2 ;;
esac
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
export SOURCE_REPO=$fixture/source APP_ROOT=$fixture/app HEALTH_TRIES=1
mkdir -p "$SOURCE_REPO"/{docs,server} "$APP_ROOT" "$fixture/bin"
export PATH="$fixture/bin:$PATH"
git -C "$SOURCE_REPO" init -b "$branch" -q
echo 'console.log("ok")' > "$SOURCE_REPO/server/$entry.mjs"
echo v1 > "$SOURCE_REPO/docs/index.html"
commit(){
 git -C "$SOURCE_REPO" add .
 git -C "$SOURCE_REPO" -c user.name=Test -c user.email=test@example.invalid commit -qm version
 git -C "$SOURCE_REPO" rev-parse HEAD
}
cat > "$fixture/bin/sudo" <<'SH'
#!/bin/bash
echo "$@" >> operations
if [[ $3 == start && -n ${BACKUP_FAILURE:-} ]]; then exit 1; fi
SH
cat > "$fixture/bin/curl" <<'SH'
#!/bin/bash
source current/version.env
if [[ $OPS_TARGET == members ]]; then
 [[ "$*" == *:3092/healthz ]] || exit 1
else
 [[ "$*" == *:3090/healthz ]] || exit 1
fi
[[ $RELEASE_ID != "${BAD_RELEASE:-}" ]] || exit 1
echo "{\"version\":\"$RELEASE_ID\"}"
SH
chmod +x "$fixture/bin/"*
first=$(commit)
bash ops/deploy.sh "$first"
echo v2 > "$SOURCE_REPO/docs/index.html"
second=$(commit)
if BACKUP_FAILURE=1 bash ops/deploy.sh "$second"; then exit 1; fi
test "$(cat "$APP_ROOT/current/docs/index.html")" = v1
if BAD_RELEASE="$second" bash ops/deploy.sh "$second"; then exit 1; fi
test "$(cat "$APP_ROOT/current/docs/index.html")" = v1
test ! -e "$APP_ROOT/maintenance"
bash ops/deploy.sh "$second"
test "$(cat "$APP_ROOT/current/docs/index.html")" = v2
grep -q "start $service-backup@release" "$APP_ROOT/operations"
if bash ops/deploy.sh "$first"; then exit 1; fi
echo "$OPS_TARGET" 'Backup failure, health rollback, successful promotion and stale SHA rejection PASS'
