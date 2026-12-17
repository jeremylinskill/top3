# Production release — December 16, 2026 — Phase 2

## Verified deployment

- GitHub PR #6, squash-merged commit `b0b15a71bf6a92e7fd018aeee9873d272890c738`.
- Release tag `production-2026-12-16-phase2`.
- Production EAS update group `24f2a87b-c59b-4020-bab2-708075171989`.
- Runtime: `1.2.0`.
- iOS: `01a281e5-e02f-7ef2-acb0-887b2f736cea`.
- Android: `01a281e5-e02f-72f2-bb0e-56d449184450`.

## Released functionality

- Movie franchise requests and fulfillment.
- Franchise destinations in the notification composer.
- Campaign routing, scheduled campaign support and Home banners.
- Dynamic support for eligible active franchises.
- Existing request, privacy and broadcast safeguards retained.

## Backend

Migration `20261216213000_enable_movie_franchise_requests_campaigns.sql`
applied and registered in Production.

Edge Functions deployed:

- send-push-notification
- send-campaign-notification
- process-scheduled-test-notifications
- process-scheduled-broadcast-notifications
- manage-notification-campaigns

Pre-deployment campaign history contained seven sent broadcast
campaigns and nine sent test campaigns. No active campaigns
were reported.

Backup:
`~/Top3-Backups/production-pre-franchise-phase2-20261216-214050`.

Roles, schema and data backed up. Checksums verified by the
guarded deployment sequence. Storage excluded; restoration
not rehearsed.

## Validation

- TypeScript and automated application tests passed.
- Disposable database regression tests passed.
- Development backend and combined device checks passed.
- Required GitHub Production checks passed.
- Production release validation and publication completed.
- Post-publication EAS verification passed.
- Owner confirmed both installed mobile apps operate normally,
  franchise request submission and fulfillment work, franchise
  destinations appear in the composer, and test notification
  delivery and routing work.

## Accepted limitations

- Older-client compatibility remains unverified.
- Full-audience franchise delivery remains untested.
- Production scheduled test delivery was not separately retested;
  Development scheduled test delivery passed.
- Existing dependency vulnerabilities remain unresolved.
- Earlier outstanding Phase 1 follow-up remains applicable.

No new native builds, store submissions, website deployments
or full-audience test notifications were authorized.

Preserve all earlier verified release tags. App rollback alone
does not reverse the database or Edge Function changes.

See [Phase 1 release record](PRODUCTION_RELEASE_2026-12-16.md)
and [Production release procedure](PRODUCTION_RELEASE_PROCEDURE.md).
