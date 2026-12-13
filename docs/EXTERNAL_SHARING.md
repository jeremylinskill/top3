# External sharing

Status: released December 13, 2026; iPhone verified. See [CHANGELOG.md](CHANGELOG.md) for the release record and [CURRENT_STATE.md](../CURRENT_STATE.md) for pending work.

## Product and privacy contract

Existing and future published lists belonging to public profiles are eligible for anonymous external viewing, including when another person shares the list. Private profiles, unpublished/removed lists and deleted or currently banned accounts are excluded. No additional per-list opt-in was introduced. Anonymous viewers receive a restricted projection of profile display name, username, avatar, list title/category, publication date and the first three ranked items with display metadata. No emails, private messages or session tokens belong in the share payload. Changing profile/list eligibility prevents future live access; third-party cached previews or copies may persist. Noindex/noarchive is a crawler directive, not an access-control boundary. Anonymous viewers cannot be identified for account-specific blocking. The policy revision date is December 13, 2026; consent and artwork licensing review remain open.

## App and website integration

- `lib/share.ts` prepares a published list link using authenticated POST `https://top3taste.com/share/<collection-id>/prepare` in non-development builds connected to Production. It validates the collection ID and returned path/mode, uses a 15-second timeout and rejects redirects. It sends the session bearer only to the exact approved origin. No token in shared URLs. Eligible requests return a named URL or a signed personal URL. The native share sheet shares the HTTPS URL once. Ineligible or failed preparation shows an alert, not a fallback that bypasses privacy restrictions.
- Existing feed, category feed, published-list and profile sharing entry points use the shared implementation. Internal direct-message sharing and overall ranking sharing are separate and unchanged by this release.
- The Worker validates origin/environment, queries the public RPC with a publishable key, validates authenticated ownership via Supabase Auth and an RLS-protected collection lookup, and uses environment-bound HMAC signatures for personal previews (`?share=mine&sig=...`). Never use service-role credentials for this path. An unsigned/invalid personal mode uses named presentation where eligible. Signed personal wording persists when forwarded.
- Website list page includes profile, category, title, ranked items and artwork. Desktop Get the app CTA scrolls to downloads; mobile Open in Top 3 uses `top3:///published-top3?postId=post-<uuid>` and a timed store fallback. Install detection is not guaranteed; native universal/app links are a separate future project. Apple App Store and Google Play links remain available.

## Database

`supabase/migrations/20261213210000_add_public_shared_collection.sql` defines `public.get_public_shared_collection(uuid)` as STABLE SECURITY DEFINER with empty search path and explicit eligibility predicates. `anon` alone has execute permission; PUBLIC and authenticated are revoked. The projection is allowlisted, with at most three items. The existing `can_view_published_collection` function is additionally called. Production migration was applied through SQL Editor and migration history repaired. Direct anonymous RPC access exists independently of Cloudflare; revoking its execute permission is necessary if anonymous exposure must be disabled.

## Website and previews

Website repository: `jeremylinskill/top3-site`. Worker `src/worker.js`, renderer `src/social-renderer.mjs`, ownership `src/share-ownership.mjs`, metrics `src/metrics.mjs`. Shared styles/scripts and graphic assets live under `public/`. Dynamic JPEG is 1200×630 with a branded phone, actual three-item content and personal/named wording. Render failure or invalid renderer response uses the static `public/images/top3-social-fallback.jpg`; verify eligibility before serving any preview or fallback. Artwork fetches are allowlisted by HTTPS host/path (TMDB, Google Books, IGDB, Apple media), limited by type/size/time and do not follow redirects. Missing images use placeholders. Provider and emoji rights are not confirmed. The Inter Latin font path may need expanded international coverage.

## Environments

Production Worker `top3-site`, origin `https://top3taste.com`, database ref `nxtowcheatxouypzqkzc`, config `wrangler.production.jsonc`, `SHARING_ENV=production`, `PUBLIC_SHARING_ENABLED=true` at release. Development Worker `top3-site-development`, origin `https://dev.top3taste.com`, database ref `kkltzygebomopysklaqq`; development local test used `EXPO_PUBLIC_TOP3_LOCAL_SHARE_TEST=1`, local origin port 8789 and the development client. Development staging was limited to approved test IDs; never assume it uses the latest Production implementation or that IDs match across projects. Production Worker also has a workers.dev address, but sharing is restricted to the approved origin. Secrets `SUPABASE_PUBLISHABLE_KEY` and `SHARE_SIGNING_KEY` are environment-specific and stored outside tracked source. Never print or commit their values. Local Production secret file: `~/.config/top3/production-sharing-secrets.json` (private permissions). Keep development and production credentials separate.

## Cost and operational controls

Cloudflare Images rendering can consume multiple unique transformations per preview. Historical observation before release: 106 of 5,000 monthly transformations used; this is not a current balance or a promise of free usage. Monitor dashboard and fallback behaviour; do not buy additional credits or change plans without approval. The static fallback is not a privacy bypass. Dynamic previews are best-effort.

## Verification

Development iOS personal and named previews, eight supported content categories, private/removed/unpublished controls and fallback logic were tested. Production public GET returned 200; removed/unpublished GET returned 404. Production iPhone owner confirmed the sharing checklist; Android bundle exported and update published, but no physical-device pass. Production private-profile rejection and no-app fallback tests remain outstanding. Run tests with controlled accounts; never publish private fixture IDs or access tokens. See the release record for exact deployment and rollback checkpoints.
