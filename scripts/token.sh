#!/usr/bin/env bash
set -eu
set +x
read -r -s -p 'Test account bearer token: ' secret
printf '\n' >&2
printf '%s' "$secret" | node "$(dirname "$0")/verify.js" token "$1" "$2"
