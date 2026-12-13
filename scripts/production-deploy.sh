#!/usr/bin/env bash

set -euo pipefail

fail() {
  printf '\nERROR: %s\n' "$1" >&2
  exit 1
}

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

BASELINE="${1:-}"
GROUP="${2:-}"
RUNTIME="${3:-}"
MESSAGE="${4:-}"
MODE="${5:---validate}"

[[ -n "$BASELINE" ]] || fail "Missing release baseline tag."
[[ -n "$GROUP" ]] || fail "Missing deployed update group."
[[ -n "$RUNTIME" ]] || fail "Missing approved runtime."
[[ -n "$MESSAGE" ]] || fail "Missing release description."

[[ "$RUNTIME" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || \
  fail "Invalid runtime version."

[[ "$MODE" == "--validate" || "$MODE" == "--publish" ]] || \
  fail "Invalid deployment mode."

echo ""
echo "Top 3 — Controlled Production Release"
echo "-------------------------------------"

COMMIT="$(git rev-parse HEAD)"

echo "Release commit: $COMMIT"
echo "Baseline: $BASELINE"
echo "Runtime: $RUNTIME"
echo "Description: $MESSAGE"
echo "Mode: $MODE"

# Stage 1 — Source integrity and TypeScript.
bash scripts/production-preflight.sh "$BASELINE"

# Stage 2 — Verify the currently deployed release.
node scripts/production-eas-check.cjs \
  "$BASELINE" "$GROUP" "$RUNTIME"

# Stage 3 — Environment, runtime and mobile bundles.
eas env:exec production \
  "bash scripts/production-bundle-check.sh $RUNTIME"

# Stage 4 — Present complete release changes for review.
echo ""
echo "Complete changes since the deployed baseline:"
git --no-pager diff --name-status "$BASELINE" HEAD
git --no-pager diff "$BASELINE" HEAD

[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || \
  fail "Release commit changed during validation."

[[ -z "$(git status --porcelain)" ]] || \
  fail "Working tree changed during validation."

echo ""
echo "All automated release checks passed."

if [[ "$MODE" == "--validate" ]]; then
  echo "Validation-only mode. Nothing published."
  exit 0
fi

# Stage 5 — Explicit human approval.
[[ -t 0 ]] || fail "Interactive approval required."

echo ""
echo "Review all changes before approving this release."
echo "This will update the LIVE Production application."
echo ""
echo "Confirm that release scope, backend compatibility,"
echo "and required device testing have been reviewed."
echo ""
echo "To authorize publication, enter the full commit hash:"
echo "$COMMIT"

read -r APPROVAL

[[ "$APPROVAL" == "$COMMIT" ]] || \
  fail "Deployment approval did not match."

# Recheck source and live deployment immediately before publication.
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
  "$BASELINE" "$GROUP" "$RUNTIME"

eas env:exec production \
  'node scripts/production-environment-check.cjs'

echo ""
echo "Publishing approved Production update..."

eas update \
  --channel production \
  --environment production \
  --platform all \
  --message "$MESSAGE"

echo ""
echo "Publication command completed."
echo "Verify the EAS update group and both installed apps."
echo "Record the release before creating a new verified tag."
