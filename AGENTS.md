# Expo HAS CHANGED

<!-- top3-release-2026-12-13 -->
## Mandatory Production release controls — December 13, 2026

- The protected `production` branch is authoritative for released app source. The deployed tag and EAS group establish the actual live baseline. A documentation-only merge is not a deployment.
- Never publish from Development or merge all of Development into Production for an isolated fix. Work from a clean Production worktree; isolate approved commits, inspect the complete diff, use a PR and required Production checks, squash merge, then synchronize locally.
- Use `scripts/production-deploy.sh` and `scripts/production-native-build.sh` on the protected Production branch, with explicit baseline, group, runtime and approval. Validate first. Do not bypass these scripts or publish a native build without separate authorization.
- Check backend identity, environment flags, runtime, both platform bundles, release scope, migration compatibility and live devices. Record actual test results; deferred tests must remain explicit.
- Production data is authoritative. Never run a blanket database push, reset or migration repair on the wrong project. Apply only reviewed migrations; verify function permissions and history separately. Never expose credentials or service-role keys.
- No paid upgrades, extra credits, or unapproved external actions. Preserve prior checkpoints. Record release outcomes before setting new tags. Never move or delete a verified release tag.
- Review the website and database as separate release surfaces. A disabled Worker does not block the anonymous RPC. Coordinate rollback across app, Worker and database, with explicit owner approval.
- Preserve unrelated dirty Development files; do not stash, reset, stage or commit them implicitly. Do not treat an absent test or an automated bundle export as a physical-device pass.

Read [Production procedure](docs/PRODUCTION_RELEASE_PROCEDURE.md) and [current state](CURRENT_STATE.md) before Production work.
<!-- /top3-release-2026-12-13 -->

Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.
