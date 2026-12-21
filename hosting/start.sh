#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .next/standalone/server.js ] || npm run build
mkdir -p .next/standalone/.next/static
cp -R .next/static/. .next/standalone/.next/static/
exec node --env-file-if-exists=.env.local hosting/gateway.mjs
