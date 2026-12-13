#!/usr/bin/env bash

set -euo pipefail

fail() {
  printf '\nERROR: %s\n' "$1" >&2
  exit 1
}

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

PLATFORM="${1:-}"
BASELINE="${2:-}"
GROUP="${3:-}"
DEPLOYED_RUNTIME="${4:-}"
TARGET_VERSION="${5:-}"
MODE="${6:---validate}"

case "$PLATFORM" in
  ios) PROFILE="production" ;;
  android) PROFILE="android-production" ;;
  *) fail "Specify ios or android." ;;
esac

[[ -n "$BASELINE" ]] || fail "Missing release baseline."
[[ -n "$GROUP" ]] || fail "Missing deployed update group."

[[ "$DEPLOYED_RUNTIME" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || \
  fail "Invalid deployed runtime."

[[ "$TARGET_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || \
  fail "Invalid target application version."

[[ "$MODE" == "--validate" || "$MODE" == "--build" ]] || \
  fail "Invalid build mode."

COMMIT="$(git rev-parse HEAD)"

echo ""
echo "Top 3 — Controlled Production Native Build"
echo "------------------------------------------"
echo "Platform: $PLATFORM"
echo "Profile: $PROFILE"
echo "Commit: $COMMIT"
echo "Deployed runtime: $DEPLOYED_RUNTIME"
echo "Target version: $TARGET_VERSION"
echo "Mode: $MODE"

bash scripts/production-preflight.sh "$BASELINE"

node scripts/production-eas-check.cjs \
  "$BASELINE" "$GROUP" "$DEPLOYED_RUNTIME"

node - "$PROFILE" "$PLATFORM" <<'NODE'
const [name, platform] = process.argv.slice(2);
const profiles = require('./eas.json').build;

function check(label, condition) {
  if (!condition) {
    console.error(`FAIL: ${label}`);
    process.exit(1);
  }
  console.log(`PASS: ${label}`);
}

const base = profiles.production;
const selected = profiles[name];

check('Production build profile exists', !!base && !!selected);
check('No unexpected base profile inheritance', !base.extends);

if (platform === 'android') {
  check('Android inherits Production',
    selected.extends === 'production');
}

const effective = {
  ...base,
  ...base[platform],
  ...selected,
  ...selected[platform]
};

check('Production build channel',
  effective.channel === 'production');

check('Production build environment',
  effective.environment === 'production');

check('Store distribution',
  (effective.distribution || 'store') === 'store');

check('Not a development client',
  !effective.developmentClient);

check('No profile environment overrides',
  [base, base[platform], selected, selected[platform]]
    .every(profile => !Object.keys(profile?.env || {}).length));

if (platform === 'android') {
  check('Android App Bundle format',
    effective.buildType === 'app-bundle');
} else {
  check('Not an iOS simulator build',
    !effective.simulator);
}

NODE

eas env:exec production \
  "bash scripts/production-bundle-check.sh $TARGET_VERSION"

git --no-pager diff --name-status "$BASELINE" HEAD
git --no-pager diff "$BASELINE" HEAD

[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || \
  fail "Release commit changed."

[[ -z "$(git status --porcelain)" ]] || \
  fail "Working tree changed."

echo ""
echo "Native build validation passed."

if [[ "$MODE" == "--validate" ]]; then
  echo "Validation-only mode. No build requested."
  exit 0
fi

[[ -t 0 ]] || fail "Interactive approval required."

echo ""
echo "This will request a Production EAS build."
echo "It may consume your build allowance or incur charges."
echo "Confirm native compatibility and release scope."
echo ""
echo "To authorize the build, enter:"
echo "BUILD $PLATFORM $COMMIT"

read -r APPROVAL

[[ "$APPROVAL" == "BUILD $PLATFORM $COMMIT" ]] || \
  fail "Build approval did not match."

git fetch origin production

[[ "$(git branch --show-current)" == "production" ]] || \
  fail "Production branch changed."

[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || \
  fail "Release commit changed."

[[ "$(git rev-parse origin/production)" == "$COMMIT" ]] || \
  fail "Remote Production commit changed."

[[ -z "$(git status --porcelain)" ]] || \
  fail "Working tree is no longer clean."

node scripts/production-eas-check.cjs \
  "$BASELINE" "$GROUP" "$DEPLOYED_RUNTIME"

eas env:exec production \
  'node scripts/production-environment-check.cjs'

eas build --platform "$PLATFORM" --profile "$PROFILE"

echo ""
echo "Review the resulting EAS build before store submission."
echo "Store submission and publication require separate approval."
