# Top 3 — Production Release Procedure

<!-- top3-release-2026-12-16-phase2 -->
## Current operational checkpoint — Phase 2

Production runtime `1.2.0`, verified release tag `production-2026-12-16-phase2` at `b0b15a71bf6a92e7fd018aeee9873d272890c738`, EAS update group `24f2a87b-c59b-4020-bab2-708075171989`. Movie franchise requests, fulfillment and notification campaign support are live. Both installed mobile apps and the Phase 2 Production functionality checks passed. Older-client compatibility, full-audience delivery and dependency remediation remain outstanding.

See [Phase 2 release record](PRODUCTION_RELEASE_2026-12-16_PHASE2.md). Earlier release checkpoints below are historical.
<!-- /top3-release-2026-12-16-phase2 -->

<!-- top3-release-2026-12-16 -->
## Current operational checkpoint — December 16, 2026

Production runtime `1.2.0`, Git tag `production-2026-12-16` at `0ea4e893367439dcbe7a6500bb231649139d2eee`, EAS update group `90e30dd1-4ba6-4fed-80b3-3741119e9b54`. Both mobile updates published and verified; owner confirmed live franchise functionality. James Bond (25), MCU (38), and Star Wars (13) are active. Four database migrations and the separate 76-movie import completed. Franchise request sending remains disabled. Legacy-client compatibility, dynamic preview artwork and dependency remediation remain outstanding.

Keep the December 12 and December 13 recovery tags intact. Re-read the live EAS channel and confirm the actual baseline before every new approved release. The following is a validation-only example for the next release:

```bash
bash scripts/production-deploy.sh \
  production-2026-12-16 \
  90e30dd1-4ba6-4fed-80b3-3741119e9b54 \
  1.2.0 \
  "Approved release description" \
  --validate
```

Publication, native builds, database changes and rollback require their own approvals. See [December 16 release record](PRODUCTION_RELEASE_2026-12-16.md) for exact IDs, safeguards and limitations. All earlier release checkpoint sections below are historical.
<!-- /top3-release-2026-12-16 -->

<!-- top3-release-2026-12-13 -->
## Historical operational checkpoint — December 13, 2026

The protected branch rules, required GitHub Production checks, integrated validation and interactive publishing path were exercised successfully in PRs #1/#2 and the December 13 release. The earlier implementation-checkpoint language below is historical.

Previously deployed tag: `production-2026-12-13`; EAS group `4fe0504d-7107-48d2-94ab-e5dace542f5f`; runtime `1.2.0`. Keep the December 12 tag intact. For the next approved release, re-read the live channel and confirm the actual baseline; do not assume this record stays current.

```bash
bash scripts/production-deploy.sh \
  production-2026-12-13 \
  4fe0504d-7107-48d2-94ab-e5dace542f5f \
  1.2.0 \
  "Approved release description" \
  --validate
```

Only after scope, compatibility, cost and device-test limitations are reviewed, use the same arguments with `--publish`, and enter the exact reviewed commit hash when prompted. Native build and store submission are separate approvals. Do not execute the example from Development. For backend/website changes review [EXTERNAL_SHARING.md](EXTERNAL_SHARING.md) and [CHANGELOG.md](CHANGELOG.md). A rollback must be approved separately; recheck live state, restore the chosen EAS/Worker checkpoint as appropriate, and revoke anonymous RPC execution if disabling anonymous sharing. Existing cached third-party previews may persist. Revalidate after any rollback.
<!-- /top3-release-2026-12-13 -->

Established: December 12, 2026

## Mandatory release rules

- The production Git branch is the authoritative application release source.
- Development branches must never be used to publish Production updates.
- Create release candidate branches from production.
- Cherry-pick or selectively implement approved changes.
- Never merge an entire Development branch into production.
- Review the complete release diff, including indirect dependencies.
- All Production changes must go through a pull request.
- Automated validation must pass before merging.
- Merging into production does not authorize or initiate deployment.
- Publication requires separate, explicit approval.
- Never bypass the guarded scripts with direct Production EAS commands.
- Production database migrations and Edge Functions require separate approval.
- Never automatically submit or publish native builds to app stores.
- Never incur additional build or service charges without approval.

## Historical recovery baseline — December 12, 2026

Recovery release: December 12, 2026 (Toronto local date)

Git tag:
production-2026-12-12

Git commit:
4cf93171435ca5a42fab0dc5e1411768724b4784

EAS update group:
0010d3d6-de7b-4dc2-94e4-7224a6250cd5

Runtime:
1.2.0

iOS update:
01a26ccd-3f9d-7cb3-bb71-6a350c3019c6

Android update:
01a26ccd-3f9d-7f0b-9ed7-392f9ce7b8b3

Release scope:
Restore the approved pre-Games application baseline while
retaining rank-position and external sharing fixes.

Verification:
- EAS publication confirmed for both platforms.
- Production channel, runtime and deployed Git commit verified.
- iOS recovery confirmed on the physical iPhone.
- Android physical-device verification remains outstanding.
- Production backend state requires separate verification.
- Games must remain excluded until explicitly approved.

## Environment separation

Development Supabase:
kkltzygebomopysklaqq

Production Supabase:
nxtowcheatxouypzqkzc

Production EAS environment: production
Production EAS channel: production
Production EAS update branch: production

Production data is authoritative.
Never overwrite Production with Development data.

## Release workflow

1. Confirm the currently deployed Production baseline.
2. Create a release candidate from production.
3. Include only explicitly approved changes.
4. Review the complete diff against the deployed baseline.
5. Verify backend dependencies and native compatibility.
6. Complete applicable Development and device testing.
7. Open a pull request targeting production.
8. Confirm automated checks pass.
9. Review and merge the approved pull request.
10. Synchronize the local production branch.
11. Run the guarded validation-only procedure.
12. Review the results and obtain explicit release approval.
13. Run the guarded publication or native build procedure.
14. Verify the resulting EAS release or build.
15. Complete applicable physical-device verification.
16. Record release IDs, Git commit, scope and testing results.
17. Create and push the appropriate verified release tag.
18. Update the release documentation.

## OTA validation

Run from the clean, synchronized production branch.

bash scripts/production-deploy.sh \
  production-2026-12-16-phase2 \
  24f2a87b-c59b-4020-bab2-708075171989 \
  1.2.0 \
  "Approved release description" \
  --validate

Replace the baseline tag, update group and runtime with
the applicable current release values.

Publication requires --publish instead of --validate,
followed by manual confirmation of the full Git commit.

The OTA procedure targets the existing deployed runtime.

## Native build validation

iOS:

npm run build:ios:production -- \
  production-2026-12-16-phase2 \
  24f2a87b-c59b-4020-bab2-708075171989 \
  1.2.0 1.2.0 --validate

Android:

npm run build:android:production -- \
  production-2026-12-16-phase2 \
  24f2a87b-c59b-4020-bab2-708075171989 \
  1.2.0 1.2.0 --validate

The two version arguments represent the currently deployed
runtime and the approved target application version.

Actual builds require --build and explicit manual approval.

Native builds, store submissions and store publication
are distinct operations.

## Recovery and incident response

- Stop further Production deployments immediately.
- Identify the unexpected release group and Git commit.
- Confirm the last approved compatible release.
- Review the appropriate recovery or rollback procedure.
- Obtain explicit approval before executing recovery.
- Verify recovery on affected platforms.
- Document the incident and corrective action.
- Do not reset or overwrite Development work.
- Do not roll back the database automatically.

## Safeguard limitations

Local scripts reduce accidental publication risk but
cannot prevent direct EAS commands from bypassing them.

GitHub rules and required checks must be confirmed
as enforced before relying on them.

Automated checks cannot establish feature approval,
complete functional correctness or backend compatibility.

Bundle validation is not physical-device testing or proof
of the exact subsequently published artifact.

Changes to EAS channel mappings, staged rollouts,
runtime strategies or platform-specific releases may
require updates to the safeguard scripts.

## Implementation status

The local safeguard scripts have been created and tested
for wrong-branch rejection. Production environment,
deployed baseline and mobile bundle checks have passed.

Historical implementation checkpoint: these items were initially outstanding.
As of December 13, GitHub checks, branch enforcement, integrated validation
and controlled Production publication have been exercised successfully.
