#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then npm ci; fi
npm run build
npm run worker &
worker=$!
trap 'kill "$worker" 2>/dev/null || true' EXIT
npm run start -- --port 4317
