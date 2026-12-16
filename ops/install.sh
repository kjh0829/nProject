#!/usr/bin/env bash
# Dedicated fresh Ubuntu 24.04 instance. Review before running with sudo.
set -Eeuo pipefail
cd "$(dirname "$0")"
host=${1:?Supply your DNS host name}
key=${2:?Supply path to deployment public key}
[[ $EUID == 0 && $host =~ ^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$ && -f $key ]]
pub=$(cat "$key")
[[ $pub =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+(\ [^[:cntrl:]]*)?$ ]]
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 ]]
if [[ -f /etc/caddy/Caddyfile && ! -f /etc/alchankki/game.env ]]; then
 echo 'Use a fresh host with no existing Caddy configuration';exit 1
fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y curl ca-certificates gpg git sudo openssh-client
ssh-keygen -lf "$key" >/dev/null
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
echo 'deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main' >/etc/apt/sources.list.d/nodesource.list
apt-get update
apt-get install -y nodejs caddy
/usr/bin/node -e 'if(process.versions.node.split(".")[0]!="24")process.exit(1)'
for u in gameapp gamepublish; do
 if ! id "$u" >/dev/null 2>&1; then useradd --system --user-group --create-home --shell /bin/bash "$u"; fi
done
install -d -o gameapp -g gameapp -m 2750 /var/lib/alchankki
install -d -o gameapp -g gameapp -m 700 /var/backups/alchankki
install -d -o gamepublish -g gamepublish -m 755 /srv/alchankki
install -d -m 755 /usr/local/lib/alchankki
install -d -m 700 /etc/alchankki
install -m 755 deploy.sh receive.sh /usr/local/lib/alchankki/
install -m 644 monitor.mjs ../server/{snapshot,runtime,database}.mjs /usr/local/lib/alchankki/
if [[ ! -e /var/lib/alchankki/game.sqlite ]]; then
 [[ ! -e /srv/alchankki/current ]] || { echo 'Restore the missing production database first';exit 1; }
 runuser -u gameapp -- /usr/bin/node --input-type=module -e 'import {openDatabase} from "/usr/local/lib/alchankki/database.mjs";process.umask(0o077);openDatabase("/var/lib/alchankki/game.sqlite").close()'
fi
install -m 644 ./*.service ./*.timer /etc/systemd/system/
install -d -m 700 -o gamepublish -g gamepublish /home/gamepublish/.ssh
echo "restrict,command=\"/usr/local/lib/alchankki/receive.sh\" $pub" > /home/gamepublish/.ssh/authorized_keys
printf '%s\n' 'gamepublish ALL=(root) NOPASSWD: /usr/bin/systemctl stop alchankki.service, /usr/bin/systemctl restart alchankki.service, /usr/bin/systemctl start alchankki-backup@release.service' > /etc/sudoers.d/alchankki
chmod 440 /etc/sudoers.d/alchankki
visudo -cf /etc/sudoers.d/alchankki
umask 077
if [[ ! -e /etc/alchankki/game.env ]]; then
 cat >/etc/alchankki/game.env <<CONFIG
NODE_ENV=production
ORIGIN=https://$host
PORT=3090
DB_PATH=/var/lib/alchankki/game.sqlite
MAINTENANCE_FILE=/srv/alchankki/maintenance
TRUST_LOCAL_PROXY=1
ANALYTICS=off
COMMUNITY=off
CONFIG
fi
grep -Fxq "ORIGIN=https://$host" /etc/alchankki/game.env
if [[ ! -e /etc/alchankki/backup.env ]]; then
 printf '%s\n' DB_PATH=/var/lib/alchankki/game.sqlite BACKUP_DIR=/var/backups/alchankki >/etc/alchankki/backup.env
fi
umask 022
install -d /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=120M\nMaxRetentionSec=14day\n' >/etc/systemd/journald.conf.d/alchankki.conf
sed "s/{\$GAME_DOMAIN}/$host/" Caddyfile >/etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl restart systemd-journald caddy
systemctl enable caddy alchankki.service
systemctl start alchankki-backup@daily.service
systemctl enable --now alchankki-daily.timer alchankki-monitor.timer
