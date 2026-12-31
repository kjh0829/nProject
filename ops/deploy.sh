#!/usr/bin/env bash
# Run as the unprivileged publisher, with a pinned SHA from CI.
set -Eeuo pipefail
umask 022
case ${OPS_TARGET:-guest} in
 guest)
  root=${APP_ROOT:-/srv/alchankki}
  ref=refs/heads/master service=alchankki port=3090 entry=main ;;
 members)
  root=${APP_ROOT:-/srv/runway-members}
  ref=refs/heads/cloud/runway-pop service=runway-members port=3092 entry=live-members ;;
 *) exit 2 ;;
esac
sha=${1:?Supply the tested commit}
[[ $sha =~ ^[0-9a-f]{40}$ ]] || exit 2
cd "$root"
exec 9>.deploy.lock
flock -n 9 || exit 3
[[ ! -e maintenance ]] || { echo 'Maintenance already active'; exit 4; }
mkdir -p releases
old=$(readlink current || true)
next=releases/$sha
if [[ -n "$old" && ! -d "$old" ]]; then exit 5; fi
ctl(){ sudo -n /usr/bin/systemctl "$@"; }
health(){
 for ((n=0; n<${HEALTH_TRIES:-20}; n++)); do
  if curl --max-time 2 -fsS "http://127.0.0.1:$port/healthz" | grep -Fq "\"version\":\"$1\""; then return 0; fi
  sleep 1
 done
 return 1
}
swap(){ ln -sfn "$1" current.next && mv -Tf current.next current; }
tmp=$(mktemp -d "$root/.stage.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
git -C "$tmp" init -q
git -C "$tmp" fetch -q --depth 1 "${SOURCE_REPO:-https://github.com/kjh0829/nProject.git}" "$ref"
[[ $(git -C "$tmp" rev-parse FETCH_HEAD) == "$sha" ]] || { echo 'Commit superseded'; exit 6; }
git -C "$tmp" checkout -q FETCH_HEAD -- docs server
rm -rf "$tmp/.git"
printf '%s\n' "RELEASE_ID=$sha" > "$tmp/version.env"
chmod 755 "$tmp"
node --check "$tmp/server/$entry.mjs"
if [[ ! -d $next ]]; then mv "$tmp" "$next"; fi
if [[ $old == "$next" ]] && health "$sha"; then exit 0; fi
touch maintenance
rollback(){
 trap - ERR INT TERM
 echo "$(date -u +%FT%TZ) failed $sha" >> history
 if [[ -n "$old" ]]; then
  swap "$old" && ctl restart "$service.service" && health "${old##*/}" && rm -f maintenance || echo 'Recovery required, maintenance remains active'
 else
  ctl stop "$service.service" || true
  rm -f current maintenance
 fi
 exit 1
}
trap rollback ERR INT TERM
# Quiesce the service before taking a verified SQLite snapshot.
if [[ -n "$old" ]]; then ctl stop "$service.service"; fi
ctl start "$service-backup@release.service"
swap "$next"
ctl restart "$service.service"
health "$sha"
echo "$(date -u +%FT%TZ) deployed $sha previous=$old" >> history
rm -f maintenance
trap - ERR INT TERM
# Keep current, previous, and the five newest builds.
find releases -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' | sort -nr | tail -n +6 |
while read -r stamp dir; do
 if [[ $dir =~ ^releases/[0-9a-f]{40}$ && $dir != "$old" && $dir != "$next" ]]; then rm -rf -- "$dir"; fi
done
