#!/usr/bin/env bash

set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

EXPECTED_RUNTIME="${1:-}"

if [[ -z "$EXPECTED_RUNTIME" ]]; then
  echo "ERROR: Supply the approved runtime version."
  exit 1
fi

if [[ ! "$EXPECTED_RUNTIME" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "ERROR: Invalid runtime version."
  exit 1
fi

echo "Top 3 — Production Bundle Validation"
echo "-----------------------------------"

node scripts/production-environment-check.cjs

ACTUAL_VERSION="$(npx expo config --type public --json | node -e '
const fs = require("fs");
const config = JSON.parse(fs.readFileSync(0, "utf8"));
process.stdout.write(config.version);
')"

if [[ "$ACTUAL_VERSION" != "$EXPECTED_RUNTIME" ]]; then
  echo "ERROR: Application version does not match approved runtime."
  exit 1
fi

echo "PASS: Approved runtime $EXPECTED_RUNTIME"

EXPORT_DIR="$(mktemp -d /tmp/top3-production-bundle.XXXXXX)"

trap 'rm -rf "$EXPORT_DIR"' EXIT

npx expo export \
  --platform ios \
  --output-dir "$EXPORT_DIR/ios"

npx expo export \
  --platform android \
  --output-dir "$EXPORT_DIR/android"

for PLATFORM in ios android; do
  BUNDLE="$(find "$EXPORT_DIR/$PLATFORM" \
    -type f \( -name '*.hbc' -o -name '*.js' \) \
    -path "*/static/js/$PLATFORM/*" \
    -print -quit)"

  if [[ -z "$BUNDLE" || ! -s "$BUNDLE" ]]; then
    echo "ERROR: Missing or empty $PLATFORM bundle."
    exit 1
  fi

  echo "PASS: $PLATFORM application bundle generated"
done

echo ""
echo "Production bundle validation passed."
echo "No deployment performed."
