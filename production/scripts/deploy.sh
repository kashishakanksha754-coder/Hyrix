#!/usr/bin/env bash
# Full deploy: version-stamp assets, assemble dist/ (static site + serverless API), deploy to Vercel production.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
"$ROOT/production/scripts/stamp-assets.sh" >/dev/null
rsync -a --delete --exclude 'dev/' --exclude 'SPEC.md' --exclude '.DS_Store' --exclude 'vercel.json' --exclude '.vercel' \
  --exclude 'api/' --exclude 'package.json' --exclude 'node_modules' "$ROOT/site/" "$ROOT/dist/"
rsync -a --delete --exclude 'node_modules' "$ROOT/server/api/" "$ROOT/dist/api/"
cp "$ROOT/server/package.json" "$ROOT/dist/package.json"
cd "$ROOT/dist" && npx -y vercel@50 deploy --prod --yes --name hyrixai-cinematic 2>&1 | grep -oE '"message": "[^"]+"|Error.*'
