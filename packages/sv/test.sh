#!/usr/bin/env bash
# Release gate: create a project with sv + this add-on, then run sveet's own verify in it.
set -euo pipefail
cd "$(dirname "$0")"
bun run build
# Bun 1.4.5 caches missing node_modules dirs per process, so pre-link the local add-on before sv starts.
mkdir -p node_modules/sv/node_modules/@nerdwerk && ln -sfn "$PWD" node_modules/sv/node_modules/@nerdwerk/sv
APP="$(cd "$(mktemp -d)" && pwd -P)/app"
bunx sv create "$APP" --template minimal --types ts --add "file:$PWD" --no-download-check --install bun
cd "$APP"
bun run setup
bunx playwright install chromium > /dev/null
bun run verify
echo "✓ sv create --add @nerdwerk produced a passing sveet project at $APP"
