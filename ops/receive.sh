#!/usr/bin/env bash
set -eu
[[ ${SSH_ORIGINAL_COMMAND:-} =~ ^release\ ([0-9a-f]{40})$ ]] || exit 2
exec /usr/local/lib/alchankki/deploy.sh "${BASH_REMATCH[1]}"
