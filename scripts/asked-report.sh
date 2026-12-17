#!/usr/bin/env bash
# What visitors typed into the terminal: downloads the question log from the server and prints it grouped by the
# answer each question got, what got no answer first: the answers to write next (scripts/asked-report-lib.mjs).
#
#   scripts/asked-report.sh
#
# Credentials come from .env, as scripts/deploy.sh's do, over the same connection. The log goes to a temporary folder
# outside the repo, removed once the report is printed: nothing is written into the checkout.
set -euo pipefail
cd "$(dirname "$0")/.."

set -a; [ -f .env ] && . ./.env; set +a
: "${DEPLOY_FTP_HOST:?Set DEPLOY_FTP_HOST in .env}" "${DEPLOY_FTP_USER:?Set DEPLOY_FTP_USER in .env}"
[ -n "${DEPLOY_FTP_PASS:-}" ] || { echo "DEPLOY_FTP_PASS is empty in .env: add the FTP password first." >&2; exit 1; }

export LFTP_PASSWORD="$DEPLOY_FTP_PASS"
lftp_settings='set ftp:ssl-force true; set ftp:ssl-protect-data true; set ssl:verify-certificate true; set net:max-retries 5; set net:reconnect-interval-base 5'

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if ! lftp -u "$DEPLOY_FTP_USER" --env-password -e "$lftp_settings; mirror --no-perms --include-glob '*.jsonl' /api/asked $tmp; bye" "$DEPLOY_FTP_HOST" > /dev/null 2>&1; then
  echo "Could not download the log: no question kept yet, or the server could not be reached (is the tunnel on, as for a deploy?)." >&2
  exit 1
fi
node scripts/asked-report.mjs "$tmp"
