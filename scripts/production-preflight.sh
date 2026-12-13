#!/usr/bin/env bash

set -euo pipefail

fail() {
  printf '\nERROR: %s\n' "$1" >&2
  exit 1
}

pass() {
  printf 'PASS: %s\n' "$1"
}

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

echo ""
echo "Top 3 — Production Release Preflight"
echo "-----------------------------------"

BRANCH="$(git branch --show-current)"

[[ "$BRANCH" == "production" ]] || \
  fail "Production releases must originate from the production branch."

pass "Correct Git branch: production"

[[ -z "$(git status --porcelain)" ]] || \
  fail "Working tree contains uncommitted changes."

pass "Clean working tree"

git fetch origin production

LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/production)"

[[ "$LOCAL" == "$REMOTE" ]] || \
  fail "Local commit does not match origin/production."

pass "Local and remote Production commits match"

BASELINE="${1:-}"

[[ -n "$BASELINE" ]] || \
  fail "Specify the last verified Production release tag."

git rev-parse --verify "refs/tags/$BASELINE" \
  >/dev/null 2>&1 || \
  fail "Production release tag not found."

git merge-base --is-ancestor "$BASELINE" HEAD || \
  fail "Release baseline is not an ancestor of this commit."

pass "Valid release baseline: $BASELINE"

echo ""
echo "Current commit:"
git --no-pager log -1 --oneline

echo ""
echo "Changes since verified release:"
git --no-pager log --oneline "$BASELINE"..HEAD

git --no-pager diff --stat "$BASELINE" HEAD

git --no-pager diff --check "$BASELINE" HEAD

pass "Git diff integrity"

echo ""
echo "Running TypeScript validation..."

npm run typecheck

pass "TypeScript validation"

[[ -z "$(git status --porcelain)" ]] || \
  fail "Validation modified the working tree."

echo ""
echo "Source preflight passed."
echo "Environment and bundle validation are still required."
echo "No deployment has been performed."
