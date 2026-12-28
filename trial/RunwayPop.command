#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -f scripts/try-runway.mjs ]; then cd ..; fi
if ! node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" 2>/dev/null; then
  echo "Install Node.js 24 LTS or later from https://nodejs.org/ and reopen this file."
  read -r answer || true
  exit 1
fi
node scripts/try-runway.mjs --open
