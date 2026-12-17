# Production release — December 16, 2026

## Verified deployment

- GitHub PR #4, squash-merged commit `0ea4e893367439dcbe7a6500bb231649139d2eee`; annotated tag `production-2026-12-16`.
- EAS Production channel and branch; runtime `1.2.0`; update group `90e30dd1-4ba6-4fed-80b3-3741119e9b54`.
- iOS update `01a281b7-192d-767f-bab3-c00178019de5`; Android update `01a281b7-192d-7cea-bf3e-845a70ff5d70`.
- Guarded validation, publication and post-publication EAS baseline verification passed. Owner confirmed normal operation on iPhone 15 and Samsung, then live franchise functionality, including publishing, Profile, Feed, Discover/community ranking and external list sharing. This is not full cross-version certification or confirmation of Android public store availability.
- No new native builds, store submissions, website deployments or Edge Function deployments for this release.

## Feature scope

Movie franchises are a separate server-driven collection option kind, not themes. Create and Discover support franchise rankings. Initial Production catalogues: James Bond (25 official Eon films), Marvel Cinematic Universe (38), Star Wars (13). All 76 movies were imported while franchises were inactive; all three franchises were subsequently activated via the administrator interface and confirmed visible in Create.

The administrator editor supports catalogue additions, description edits, and activation/deactivation. Existing membership cannot be removed through this editor; fixed franchise identity and database eligibility checks protect rankings. Three distinct eligible movies are required at explicit publication. Catalogue metadata includes release year, artwork, genres and rating. Existing type/theme options remain intact (82 themes, 25 types at migration verification).

Franchise request fulfillment support is installed, but new franchise request sending is disabled. The Production sending RPC was checked before activation. Franchise-specific notification campaign support remains deferred.

## Backend and recovery

Four targeted Production migrations were applied and individually registered; all four versions were confirmed in local and remote migration history:

- `20261215230000_add_movie_franchise_foundation.sql`
- `20261215231000_add_movie_franchise_admin.sql`
- `20261215232000_add_movie_franchise_request_fulfillment.sql`
- `20261215233000_preserve_movie_franchise_metadata.sql`

The separate approved catalogue import was verified at 25/38/13 active suggestion rows with matching membership counts before activation. No Development user data was imported. Earlier unrelated migration-history discrepancies were intentionally left untouched.

Pre-migration backup: `~/Top3-Backups/production-pre-franchise-20261216-203709` (roles, schema, data; checksums verified). Restore was not rehearsed; Storage objects were not included. Preserve December 12 and December 13 Git/EAS checkpoints. For an incident, assess deactivation and coordinated rollback separately; reverting the app alone does not undo the database migrations or remove published franchise rankings. No rollback is authorized by this record.

## Accepted limitations and follow-up

- Earlier installed clients that have not received the OTA update were not physically tested; compatibility is not guaranteed.
- Android Development device testing was deferred; live Production smoke check was subsequently confirmed by the owner.
- External list sharing was confirmed; dynamic social preview artwork composition remains unverified for this feature. Existing personalized/signed sharing was not separately retested for this release.
- Existing dependency audit findings (48 non-dev advisories: 30 moderate, 16 high, 2 critical) were accepted for this release, not remediated. Actual runtime exposure is not fully established. Track security remediation separately.

See [Production release procedure](PRODUCTION_RELEASE_PROCEDURE.md) for the next release. Verify the live EAS baseline again before using the checkpoint.
