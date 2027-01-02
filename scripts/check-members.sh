#!/usr/bin/env bash
# Isolated member checks. Browser suites start their own loopback-only servers.
# Keep fixed test ports in 27000–29999, outside Linux's default ephemeral range.
# A browser from a previous suite may still have its client port in TIME_WAIT.
set -euo pipefail
cd "$(dirname "$0")/.."
export TZ=Asia/Seoul
node -e 'if (+process.versions.node.split(".")[0]<24) throw Error("Use Node.js 24 or later")'
case "${1:-all}" in
  server|all)
    node scripts/offline-catalog.mjs --check
    node --test --test-concurrency=3 tests/*.test.mjs
    ;;
  chromium|webkit) ;;
  *) echo 'Choose server, chromium, webkit or all' >&2; exit 2 ;;
esac
if [[ ${1:-all} == chromium || ${1:-all} == all ]]; then
  export BROWSER=chromium
  if [[ -z ${BROWSER_PATH:-} && ! -x /usr/bin/chromium ]]; then
    BROWSER_PATH="$(node -p 'require("playwright").chromium.executablePath()')"
    export BROWSER_PATH
  fi
  for suite in cloud member-live clear-menu reward-clarity closet-clarity social-clarity solo-trial news-sync continuation collection-missions weekly-ribbon collection-box result-missions wish-sale goals-wardrobe solo-week style-return earning-plan delivery-path cascade-speed playtime encore replay-target collection-route tour-keepsakes return-goals solo-album studio-look studio-colors style-picks cover-studio member-care fast-home fast-looks fast-flow fast-storage club compact pastel game first-result button-style touch-play touch-wardrobe touch-dialog resume-member resume-account resume-wardrobe resume-play ease-entry ease-closet ease-play ease-club member-phone phone-play phone-wardrobe phone-account member-operations member-deadlines looks wardrobe-ux studio-tailoring garment-compare studio-capsule studio-style studio-hats studio-bags studio-face-art fitting-appearance studio-shoot studio-poses studio-sleeves studio-stride studio-gait studio-hem-layers studio-rose studio-bag-motion studio-movement studio-balance studio-carry studio-raised-fabric studio-fringe studio-attachments studio-headwear studio-locks studio-mirror; do
    node "tests/$suite-browser.cjs"
  done
fi
if [[ ${1:-all} == webkit || ${1:-all} == all ]]; then
  export BROWSER=webkit
  # Each test owns its database and browser. Keep the other results even
  # when a WebKit session fails, and still fail the job for any failure.
  failed=()
  for suite in game first-result button-style clear-menu reward-clarity closet-clarity social-clarity solo-trial news-sync continuation collection-missions weekly-ribbon collection-box result-missions wish-sale goals-wardrobe solo-week style-return earning-plan delivery-path cascade-speed playtime encore replay-target collection-route tour-keepsakes return-goals solo-album studio-look studio-colors style-picks cover-studio studio-mirror member-care member-phone phone-play member-operations; do
    echo "WebKit $suite"
    node "tests/$suite-browser.cjs" || failed+=("$suite")
  done
  if (( ${#failed[@]} )); then
    printf 'WebKit failed: %s\n' "${failed[@]}" >&2
    exit 1
  fi
fi
