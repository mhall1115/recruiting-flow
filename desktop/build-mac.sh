#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:-../../outputs/Recruiting Flow.app}"
[ "$(uname -m)" = arm64 ] || { echo "Use an Apple Silicon Mac for this build"; exit 1; }
[[ ! -e "$target" ]] || { echo "Choose a new build destination"; exit 1; }
[ -d .next/standalone ] || npm run build
mkdir -p "$target/Contents/MacOS" "$target/Contents/Resources/runtime" "$target/Contents/Resources/engine"
module_cache="$(mktemp -d)"
trap 'rm -rf "$module_cache"' EXIT
cp desktop/Info.plist "$target/Contents/Info.plist"
swiftc -module-cache-path "$module_cache" -Xcc "-fmodules-cache-path=$module_cache" -swift-version 5 -O -target arm64-apple-macosx15.0 -framework AppKit -framework WebKit desktop/main.swift -o "$target/Contents/MacOS/RecruitingFlow"
runtime="$target/Contents/Resources/runtime"
swiftc -module-cache-path "$module_cache" -Xcc "-fmodules-cache-path=$module_cache" -swift-version 5 -O -target arm64-apple-macosx15.0 -framework PDFKit desktop/pdf.swift -o "$runtime/pdf-helper"
engine="$target/Contents/Resources/engine"
cp "$(command -v node)" "$runtime/node"
chmod 755 "$runtime/node"
node_license="$(dirname "$(dirname "$(command -v node)")")/LICENSE"
if [[ -f "$node_license" ]]; then cp "$node_license" "$runtime/NODE-LICENSE.txt"; fi
# Positive allowlist: never package the traced workspace data, .env files, or credential stores.
ditto .next/standalone/.next "$engine/.next"
ditto .next/static "$engine/.next/static"
ditto .next/standalone/node_modules "$engine/node_modules"
cp .next/standalone/server.js .next/standalone/package.json "$engine/"
ditto lib "$engine/lib"
cp worker.mjs desktop/supervisor.mjs desktop/browser-launcher.mjs "$engine/"
cp README.md IMPLEMENTATION_STATUS.md GATEWAY-SETUP.md OUTLOOK-START-HERE.md "$engine/"
ditto n8n "$engine/n8n"
cp sample-candidates.csv "$engine/"
if [[ -f desktop/RecruitingFlow.icns ]]; then cp desktop/RecruitingFlow.icns "$target/Contents/Resources/"; fi
codesign --force --sign - "$runtime/node"
codesign --force --sign - "$runtime/pdf-helper"
codesign --force --deep --sign - "$target"
codesign --verify --deep --strict "$target"
echo "Created $target"
