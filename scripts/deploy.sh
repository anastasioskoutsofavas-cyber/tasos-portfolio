#!/usr/bin/env bash
# Upload the built site (out/) to tasos.outboxed.net, on shared hosting with a Plesk panel, over FTPS.
#
#   scripts/deploy.sh          dry run: builds, tests, and lists what would be uploaded or removed
#   scripts/deploy.sh --live   the same, then uploads (the owner runs this)
#
# Credentials come from .env (never committed, never printed): DEPLOY_FTP_HOST, DEPLOY_FTP_USER,
# DEPLOY_FTP_PASS. The FTP account's home must be the subdomain's document root and nothing above it:
# the mirror deletes server files that are not in out/. Before uploading, the script checks that the
# account cannot see other sites' folders, and stops if it can.
# Kept on the server: .well-known (Let's Encrypt renewals), .cagefs and .cl.selector (CloudLinux), and api/asked
# (the terminal's question log, which asked.php writes there).
set -euo pipefail
cd "$(dirname "$0")/.."

set -a; [ -f .env ] && . ./.env; set +a
: "${DEPLOY_FTP_HOST:?Set DEPLOY_FTP_HOST in .env}" "${DEPLOY_FTP_USER:?Set DEPLOY_FTP_USER in .env}"
[ -n "${DEPLOY_FTP_PASS:-}" ] || { echo "DEPLOY_FTP_PASS is empty in .env: add the FTP password first." >&2; exit 1; }

# Uploads go through a WireGuard tunnel; DEPLOY_DIRECT=1 skips this check on a network the host allows.
if [ "${DEPLOY_DIRECT:-}" != 1 ] && [ "$(uname)" = Darwin ]; then
  via=$(route -n get "$DEPLOY_FTP_HOST" 2>/dev/null | awk '/interface:/ {print $2}')
  case "$via" in
    utun*) echo "Route to $DEPLOY_FTP_HOST: WireGuard tunnel ($via)" ;;
    *) echo "WireGuard is off: the route to $DEPLOY_FTP_HOST goes through ${via:-nothing}. Nothing was sent." >&2
       echo "Turn on the tunnel in the WireGuard app, then run this again." >&2
       exit 1 ;;
  esac
fi

# Never upload an untested build: build (which fails on any contact detail in out/), then the tests.
npm run build
npx vitest run
npx playwright test --reporter=line || { echo "Browser tests failed: nothing uploaded. See test-results/." >&2; exit 1; }
[ -f out/index.html ] && [ -f out/.htaccess ] && [ -f out/404.html ] || { echo "out/ is incomplete: stopping." >&2; exit 1; }

export LFTP_PASSWORD="$DEPLOY_FTP_PASS"
lftp_settings='set ftp:ssl-force true; set ftp:ssl-protect-data true; set ssl:verify-certificate true; set net:max-retries 5; set net:reconnect-interval-base 5'

# Scope check: the account's root must hold only this site, never the subscription's other domains.
root_listing=$(lftp -u "$DEPLOY_FTP_USER" --env-password -e "$lftp_settings; cls -1 /; bye" "$DEPLOY_FTP_HOST")
if printf '%s\n' "$root_listing" | grep -qiE '^/?(httpdocs|private|logs|[a-z0-9-]+\.(com|net|eu|org|info|gr))/?$'; then
  echo "The FTP account can see other sites' folders: its home is too high. Nothing was uploaded." >&2
  exit 1
fi

DRY="--dry-run"
[ "${1:-}" = "--live" ] && DRY=""
[ -n "$DRY" ] && echo "Dry run: nothing will change on the server."

# The contact form's settings, written from .env into the built site once the build has checked out/ for contact
# details: the address goes to the server only, never into the repo or the pages. Without it the form can't send,
# so a live upload stops; a dry run only says so.
if [ -n "$DRY" ]; then
  node scripts/write-contact-config.mjs out/api/contact-config.php
else
  node scripts/write-contact-config.mjs out/api/contact-config.php --required
fi

lftp -u "$DEPLOY_FTP_USER" --env-password "$DEPLOY_FTP_HOST" <<LFTP
$lftp_settings
set mirror:parallel-transfer-count 8
# Each file goes up under a temporary name and is renamed over the live one: never missing mid-upload.
set xfer:use-temp-file true
set mirror:overwrite true
mirror --reverse --delete --no-perms --verbose=1 $DRY \
  --exclude-glob .well-known/ --exclude-glob .cagefs/ --exclude-glob .cl.selector/ \
  --exclude-glob api/asked/ \
  out /
LFTP
[ -n "$DRY" ] && echo "Dry run done. To upload: scripts/deploy.sh --live" || echo "Uploaded: https://tasos.outboxed.net/"
