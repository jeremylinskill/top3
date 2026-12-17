# Top 3 — Release Checklist

<!-- top3-release-2026-12-16-phase2 -->
## Current Production release — Phase 2

Production runtime `1.2.0`, verified release tag `production-2026-12-16-phase2` at `b0b15a71bf6a92e7fd018aeee9873d272890c738`, EAS update group `24f2a87b-c59b-4020-bab2-708075171989`. Movie franchise requests, fulfillment and notification campaign support are live. Both installed mobile apps and the Phase 2 Production functionality checks passed. Older-client compatibility, full-audience delivery and dependency remediation remain outstanding.

See [Phase 2 release record](PRODUCTION_RELEASE_2026-12-16_PHASE2.md). Earlier release checkpoints below are historical.
<!-- /top3-release-2026-12-16-phase2 -->

<!-- top3-release-2026-12-16 -->
## Current Production release — December 16, 2026

Production runtime `1.2.0`, Git tag `production-2026-12-16` at `0ea4e893367439dcbe7a6500bb231649139d2eee`, EAS update group `90e30dd1-4ba6-4fed-80b3-3741119e9b54`. Both mobile updates published and verified; owner confirmed live franchise functionality. James Bond (25), MCU (38), and Star Wars (13) are active. Four database migrations and the separate 76-movie import completed. Franchise request sending remains disabled. Legacy-client compatibility, dynamic preview artwork and dependency remediation remain outstanding.

See [December 16 release record](PRODUCTION_RELEASE_2026-12-16.md). Prior release sections are historical.
<!-- /top3-release-2026-12-16 -->

<!-- top3-release-2026-12-13 -->
## Historical Production release — December 13, 2026

- App runtime 1.2.0; Production Git commit `bfd033774ddd307ba15a14fe8d84017bc57f86cf`; annotated tag `production-2026-12-13`.
- EAS Production channel/branch; update group `4fe0504d-7107-48d2-94ab-e5dace542f5f`; iOS `01a27146-58dd-7f5c-94d5-b94e219c3940`; Android `01a27146-58dd-73db-9842-ba87d7d55414`.
- Website commit `a746814`; website tag `production-2026-12-13`; Cloudflare Worker version `3da74680-778d-4cdd-a71a-722d92a0ef99`.
- Supabase migration `20261213210000_add_public_shared_collection.sql` applied manually to Production and migration history repaired successfully with CLI 2.120.0.
- GitHub Production PR #2 squash merged; required checks, source/environment/baseline validation and both mobile bundle exports passed. EAS publication and post-release baseline checks passed on both platforms.
- Owner confirmed iPhone 15 end-to-end sharing, personalized/third-party previews, webpage and app opening, internal sharing and absence of the unreleased Games feature. Android update published; physical-device testing deferred.
- Production SQL and HTTP checks passed for public, removed and unpublished lists. No private-profile Production sample was returned. Development private-profile checks previously passed.
- Website privacy, support, terms, child safety and homepage returned HTTP 200. Updated privacy policy published December 13. No new native builds or store submissions.

This is the deployed source baseline, not a claim of full cross-platform certification. See [External sharing](EXTERNAL_SHARING.md) and [Production release procedure](PRODUCTION_RELEASE_PROCEDURE.md).

See [current state](../CURRENT_STATE.md) for all remaining checks. The older release sections below are historical; do not use them as current deployment instructions.
<!-- /top3-release-2026-12-13 -->

## Current Production release procedure

Effective December 12, 2026, follow the
[Production Release Procedure](PRODUCTION_RELEASE_PROCEDURE.md)
for all application releases and native builds.

The November 1 release status and feature tracking below
are preserved as historical records, not current
Production deployment instructions.


Status: 1.1.2 submitted for store review; public release pending
Last Updated: November 1, 2026
Baseline Commit: `76d4836`
Release Scope: iOS 1.1.2 (build 17) and Android 1.1.2 (versionCode 6)

## Current release gates — 1.1.2 (November 1, 2026)

**This section is current.** Feature-by-feature checklist entries further
below were drafted at earlier development checkpoints and remain as historical
tracking; older unchecked Production tasks are not proof that the November 1
alignment deployments did not occur. Refer to
[release status](RELEASE_1_1_2_STATUS.md) for verified specifics.

### Completed / verified at this stage

- [x] iOS 1.1.2 build **17** finished; Production EAS environment,
      Supabase and `production` OTA channel.
- [x] iOS 1.1.2 (17) submitted to Apple; **Waiting for Review**.
- [x] **Manual** iOS release selected (not automatic publication).
- [x] Android 1.1.2 versionCode **6** finished with `closed-test` channel
      and **Development** EAS/Supabase environment.
- [x] Android 1.1.2 (6) submitted to Google Play **Closed testing – Alpha**;
      **In review** (managed publishing off).
- [x] Reviewed backend migration histories matched at **79 versions**.
- [x] Guarded, backed-up Production function promotions completed for
      Apple Music search, two visible-unread badge push functions, and
      admin notification draft deletion.
- [x] Focused Development Delete Draft functionality checked; local
      TypeScript verification passed for the added source.
- [x] Production scheduled broadcast full-audience delivery left disabled.

### Still required before the actual public launch

- [ ] Apple approves 1.1.2; record decision and actual date.
- [ ] When coordinated launch is ready, **manually release iOS 1.1.2**.
- [ ] Google approves versionCode 6 for closed testing; verify rollout
      to existing testers and record status.
- [ ] Verify Google Play Production-access eligibility and secure approval;
      do not assume the 12-tester / 14-day condition is already satisfied.
- [ ] Prepare a **separate Android Production-connected release** using
      Production Supabase; never publish the Dev-connected closed-test AAB.
- [ ] Decide if any genuinely new Android Development user/content requires
      a separate backed-up, non-overwriting migration to Production.
- [ ] Perform *only focused outstanding client checks*: updated onboarding,
      Discover people screens/follow navigation, badge permissions/display
      and user-visible in-app announcements on new clients.
- [ ] Record app-store public availability, actual release IDs and the
      release Git commit when verified; close the milestone afterward.

**Not required now:** another broad database parity audit, rerunning
previously passed push-canary/security cycles, deploying the legacy
immediate all-user broadcast helper, or turning on Production broadcasts.

---

## Purpose

This is the source of truth for work required to move completed
development changes into production and publish app-store releases.

It tracks release readiness, not general product development.

- Current implementation: `../CURRENT_STATE.md`
- Product priorities: `ROADMAP.md`
- Technical priorities: `TECHNICAL_ROADMAP.md`
- Completed milestones: `CHANGELOG.md`
- Historical iOS V1 launch gate: `V1_LAUNCH_BLOCKERS.md`

A feature is not considered released merely because its code has
been committed or its migration has been applied to Development.

Each platform may be released independently. Completing an iOS
requirement does not automatically complete the Android requirement.

## Status Conventions

- [x] Completed and verified at the specified stage
- [ ] Outstanding, unverified, or not yet applicable

Never check off a Production deployment, release build, store
submission, or store publication without confirming that specific
action was successful.

## Environment Separation

Development Supabase:
`kkltzygebomopysklaqq`

Production Supabase:
`nxtowcheatxouypzqkzc`

The locally linked Supabase CLI normally targets Development.

Before any backend mutation, explicitly confirm the target project.
Never promote changes to Production as part of routine development.

Do not store credentials, signing keys, or privileged secrets
in this document.

## Historical October 21 feature tracking (preserved)

The following item-level states were written for an earlier release plan.
They are retained for traceability and have **not** been rechecked one by
one. Use the current 1.1.2 release gates above when statements conflict.

### Completed in Development — Not Yet Released (October 21 baseline)

- [x] Implement Album Type: Soundtracks.
- [x] Remove Soundtrack from the standard Album Genre choices.
- [x] Preserve legacy Soundtrack list compatibility in application logic.
- [x] Apply `20261020203848_add_album_soundtracks_type.sql`
      to Development.
- [x] Apply `20261021121008_seed_album_soundtracks_suggestions.sql`
      to Development.
- [x] Add 20 curated Soundtracks search suggestions.
- [x] Add Soundtracks-specific album search filtering.
- [x] Correct long search-query field behaviour on iOS.
- [x] Typecheck and test the completed Soundtracks changes.
- [x] Commit and push the completed work (`76d4836`).

These entries do not imply that Production has been updated or
that the currently published App Store binary includes these changes.

## Album Themes — Development and Release Tracking

**Status:** Nine Themes, Featured discovery, and suggestions verified in Development; Trending qualification QA and Production release pending.

### Agreed Themes

- No-Skip Albums
- Albums That Changed My Life
- Most Underrated Albums
- Albums That Defined My Youth
- Best Album Artwork
- Guilty Pleasure Albums
- Perfect Road Trip Albums
- Albums That Got Me Through Tough Times
- Albums I Wish I Could Hear Again for the First Time

### Development

- [x] Define all nine Album Themes.
- [x] Add collection-option fallbacks.
- [x] Preserve unrestricted album search for Themes.
- [x] Avoid generic, potentially misleading Album suggestions.
- [x] Define five editorial Featured Album Themes.
- [x] Enable Trending eligibility for all nine Album Themes.
- [x] Extend Featured selection to mix editorial and eligible Trending Themes.
- [x] Prepare 135 curated search suggestions (15 per Theme).
- [x] Replace the song-only suggestion with a valid album using a corrective migration.
- [x] Verify all 135 Development suggestion records.
- [x] Pass all eight Album Themes in-app QA checks.
- [ ] Test qualified Trending Theme promotion with real or controlled activity.
- [ ] Verify the saved Theme association persists through List editing.
- [x] Create the Featured/suggestions migration.
- [x] Apply Featured/suggestions migration to Development.
- [x] Verify five editorial Featured and nine Browse Themes.
- [x] Verify 15 suggestions per Theme and initial five-chip display.
- [x] Verify suggestion shuffling and normal album searching.
- [x] Connect Trending to server-driven Theme options across categories.
- [x] Remove the requirement for three different Themes to qualify.
- [x] Validate unique-creator ranking and 30-day expiry using controlled tests.
- [x] Validate the seven-day distinct-creator ranking tiebreaker.
- [x] Add a dedicated paginated published Theme activity query.
- [x] Verify 1,203 simulated activity records across three pages.
- [x] Validate inactive, disabled and cross-category exclusions.
- [ ] Verify end-to-end Featured promotion with qualifying published activity.
- [ ] Evaluate server-side Trending aggregation as usage grows.
- [ ] Verify editorial fallback with insufficient activity.
- [x] Document the Overall-vs-Theme product rule.
- [x] Create `20261021231750_add_album_themes.sql`.
- [x] Apply Album Themes migration to Development.
- [x] Verify nine active Themes in Development.
- [x] Test Theme selection and full Create flow.
- [ ] Verify normal album search within every Theme.
- [ ] Verify saved List Theme association and editing.
- [x] Regression-test Album Types and Overall Albums.
- [x] Complete documentation and commit to GitHub.

### Production — separate approval required

- [ ] Review and approve all three Album Themes migrations.
- [ ] Apply all three approved Album Themes migrations to Production.
- [ ] Verify Production collection-option records.
- [ ] Include and test Themes in upcoming iOS and Android releases.

Themes are subjective prompts, not independently verifiable
album classifications. They intentionally do not narrow
Apple Music results.

---

## Live Albums — Development and Release Tracking

**Status:** Implemented, deployed and tested in Development; Production release pending.

### Development

- [x] Add Live Albums Type fallback and search routing.
- [x] Add conservative live title/genre classification.
- [x] Add 20 initial curated search prompts.
- [x] Create `20261021221527_add_album_live_type.sql`.
- [x] Create `20261021221528_seed_album_live_suggestions.sql`.
- [x] Apply both Live Albums migrations to Development.
- [x] Deploy updated `apple-music-search` to Development.
- [x] Verify sampled Live Albums search results and classification.
- [x] Verify suggestions, shuffling and suggestion selection.
- [ ] Verify empty-result messaging for unsuccessful Live Albums searches.
- [x] Test selecting, ranking, saving, publishing and editing Live Albums.
- [x] Complete all seven Live Albums in-app checks.
- [x] Verify regular Albums, Soundtracks and Compilations regressions.

### Production — pending separate approval

- [ ] Review and approve both Live Albums migrations.
- [ ] Apply the approved migrations to Production.
- [ ] Deploy the compatible Apple Music Edge Function.
- [ ] Verify production-connected release candidates.
- [ ] Include the tested feature in the next store releases.

Apple Music album resources do not provide a direct `isLive`
Boolean. Title/genre evidence may miss live recordings whose
names don't identify them. Artist Live Albums views may provide
a future source for improved classification.

## Compilation Albums — Development and Release Tracking

**Status:** Core feature implemented, deployed, and tested in Development; Production release pending.

### Local implementation

- [x] Add Compilations to Album Type fallbacks.
- [x] Create `20261021184317_add_album_compilations_type.sql`.
- [x] Preserve Apple Music `isCompilation` metadata.
- [x] Add compilation-only album search handling.
- [x] Pass TypeScript and whitespace checks.

### Development validation

- [x] Confirm the upstream Apple Music search candidate limit (25).
- [x] Verify compilation metadata survives album enrichment.
- [x] Test various-artists collections and greatest-hits albums.
- [x] Confirm useful results after filtering and deduplication.
- [x] Verify Compilation suggestion display, shuffling, and search selection.
- [ ] Verify empty-result messaging when no Compilations match.
- [x] Evaluate curated search terms before seeding suggestions.
- [x] Create `20261021213702_seed_album_compilations_suggestions.sql` with 20 search suggestions.
- [x] Apply Compilations suggestion migration to Development.
- [x] Verify the 20 suggestions appear and initiate correct searches.

Initial Development search findings:
- `Greatest Hits`: 10 compilation results.
- `Motown`: 10 compilation results.
- `NOW`: 4 compilation results.
- `NOW That's What I Call Music`: 0 compilation results.
- `Various Artists`: 3 compilation results.
- Regular `Abbey Road` search: 10 results returned.
- Some various-artists albums have `isCompilation=false`;
  retain Apple's classification rather than including them automatically.
- [x] Confirm the target Supabase project is Development.
- [x] Apply the Compilations Type migration to Development.
- [x] Deploy initial `apple-music-search` changes to Development.
- [x] Re-deploy `apple-music-search` to Development after
      excluding identifiable Soundtracks from Compilations.
- [x] Verify Soundtracks are excluded from Compilations while
      general Album and Soundtracks searches remain unchanged.
- [x] Test Create, search, ranking, saving, and editing.
- [x] Pass all nine in-app Compilations regression tests.

### Production release dependencies

- [ ] Review and approve both Compilations migrations for Production.
- [ ] Apply both approved Compilations migrations to Production.
- [ ] Deploy the compatible `apple-music-search` Edge Function
      to Production after verification.
- [ ] Confirm Compilations search works in release candidates.
- [ ] Verify regular Album and Soundtracks searches remain unaffected.
- [ ] Confirm the published iOS update and initial Android release
      include the tested functionality.

Do not mark Development deployment complete based solely on
local implementation. Production promotion requires separate approval.

## Production Database and Backend

- [ ] Inventory every migration added since the last confirmed
      Production database promotion.
- [ ] Confirm Production migration history and current schema.
- [ ] Confirm which backend changes are already present in Production.
- [ ] Audit all outstanding migrations for compatibility and safety.
- [ ] Review how existing Soundtrack Genre lists are stored.
- [ ] Design and test migration of those lists to Soundtracks Type.
- [ ] Preserve original list IDs, rankings, ownership, social
      interactions, and historical references.
- [ ] Verify old published iOS builds remain compatible during rollout.
- [ ] Test the migration against representative Development data.
- [ ] Define a Production backup and recovery procedure.
- [ ] Explicitly approve Production migration scope and timing.
- [ ] Apply outstanding approved migrations to Production.
- [ ] Verify Soundtracks Type and all 20 curated suggestions in Production.
- [ ] Verify existing Soundtrack lists and their social activity.
- [ ] Inventory Edge Function differences between Development and Production.
- [ ] Deploy only Edge Function changes actually required by this release.
- [ ] Review any Vault-backed push migration before Production promotion.
- [ ] Verify required Production Vault values, function settings,
      webhook configuration, and environment secrets before changes.
- [ ] Confirm Production authentication, Storage, RLS, and push delivery.

Do not assume the Development and Production backend states match.

## Release Scope and Build Planning

- [ ] Establish the exact Git commit intended for each store release.
- [ ] Compare the release baseline with the currently published iOS build.
- [ ] Identify all newly introduced functionality needing regression tests.
- [ ] Identify changes requiring a native rebuild versus Metro refresh.
- [ ] Include the pending Android home-screen icon replacement.
- [ ] Review Android native configuration and final permission manifest.
- [ ] Confirm microphone permissions are absent unless intentionally required.
- [ ] Review Android navigation, system bars, keyboard and edge-to-edge UI.
- [ ] Batch native-requiring changes to conserve monthly EAS builds.
- [ ] Explicitly approve any EAS build before starting it.
- [ ] Confirm production EAS environment values and intended backend.
- [ ] Verify the actual published iOS app's Supabase environment;
      do not infer this solely from current EAS configuration.

## iOS App Store Update

- [ ] Confirm release version and iOS build number.
- [ ] Prepare a production-configured release candidate.
- [ ] Test the release candidate on a physical iPhone.
- [ ] Verify compatibility with Production backend.
- [ ] Verify new functionality and existing critical journeys.
- [ ] Review App Store privacy disclosures, age rating and metadata.
- [ ] Update release notes and screenshots if needed.
- [ ] Complete TestFlight verification.
- [ ] Submit the new version for App Review.
- [ ] Confirm approval and planned release timing.
- [ ] Confirm the updated version is live in the App Store.

## Android / Google Play Launch

- [ ] Verify application ID, signing credentials and Play Console setup.
- [ ] Confirm final app icon, splash assets and adaptive icon.
- [ ] Confirm Android permissions and privacy declarations.
- [ ] Test device navigation and safe-area handling.
- [ ] Test keyboard and search-field behaviour.
- [ ] Test notification permissions, delivery, display and tap routing.
- [ ] Test installation, startup, onboarding and account lifecycle.
- [ ] Verify Production Supabase connectivity.
- [ ] Produce and test the intended Android release build.
- [ ] Prepare listing content, screenshots and store assets.
- [ ] Complete Data safety, content rating and relevant policy forms.
- [ ] Check the account's actual Google Play testing eligibility
      and any required closed-testing process.
- [ ] Complete the required testing and production-access steps.
- [ ] Submit and verify the initial public Google Play release.

## Cross-Platform Regression

- [ ] Signed-out onboarding and creation of the first list.
- [ ] Email confirmation, sign-in and password recovery.
- [ ] Apple authentication on iOS and Google authentication where supported.
- [ ] Account deletion and associated authorization cleanup.
- [ ] Create, edit, save, publish and delete lists.
- [ ] Category, Type, Theme and search flows.
- [ ] Soundtracks filtering, suggestions and existing migrated lists.
- [ ] Feed, Discover, Overall rankings and Taste Match.
- [ ] Profiles, follows, likes, comments and blocking.
- [ ] Notifications, push-token lifecycle and deep-link navigation.
- [ ] Audio previews, trailers and external-provider errors.
- [ ] Light and dark mode and accessibility-relevant layouts.
- [ ] Privacy, moderation and reporting flows.
- [ ] Analytics and major app error monitoring.

Run and record the applicable automated checks, device testing
and any release-specific regression results.

## Rollout and Post-Release Checks

- [ ] Confirm deployment order and any required maintenance window.
- [ ] Verify Production database changes before dependent app features launch.
- [ ] Confirm rollback and incident-response options.
- [ ] Verify release builds on production-connected devices.
- [ ] Monitor authentication, crash reports, search and push behaviour.
- [ ] Verify migrated user lists and newly created Soundtracks lists.
- [ ] Record final store versions, release dates and Git commits.
- [ ] Update `CURRENT_STATE.md`, `CHANGELOG.md`, and relevant documentation.
- [ ] Close completed items only after verifying the release outcome.

## Release Notes and Maintenance Rules

Update this file whenever a feature creates a new production migration,
Edge Function dependency, native build requirement, store disclosure,
compatibility concern, testing requirement or release blocker.

Every new release task should identify the required action and remain
unchecked until verified.

Keep implementation details in the documents that already own them.
Do not duplicate entire feature specifications here.

Review this checklist at each release checkpoint, and distinguish
development completion from Production deployment and store publication.

## Song Types — Development validation pending

- [ ] Apply `20261022022100_add_song_types.sql` to Development.
- [ ] Apply `20261022022101_seed_song_type_suggestions.sql` to Development.
- [ ] Deploy updated `apple-music-search` to Development.
- [ ] Confirm all four Types appear in Songs.
- [ ] Confirm 15 suggestions per Type and five initially shown.
- [ ] Verify suggestion shuffling and selection.
- [ ] Test actual Apple Music results across all four Types.
- [ ] Review false positives and missed recording versions.
- [ ] Confirm Overall Songs search remains unchanged.
- [ ] Verify saved and published Lists retain Song Types.
- [ ] Obtain approval before any Production deployment.

### Song Type suggestion-label QA

- [ ] Apply `20261022023000_song_type_suggestion_labels.sql`
      to Development.
- [ ] Verify Song Type chips show song titles with version
      qualifiers where appropriate.
- [ ] Verify tapping a chip places that exact text in search.
- [ ] Verify five suggestions appear and shuffle rotates them.
- [ ] Verify other categories' suggestion behaviour is unchanged.
- [ ] Include this migration in the approved Production release.

- [ ] Apply `20261022024000_align_song_suggestion_search_text.sql`
      to Development and verify all 60 Song suggestions.

### Consolidated Song Type suggestion corrections

- [ ] Apply `20261022121500_refine_song_type_suggestions.sql`
      to Development.
- [ ] Recheck corrected suggestions through the Development
      Apple Music search function.
- [ ] Verify five suggestions and shuffle for all four Types.
- [ ] Confirm tapping a suggestion uses identical search text.
- [ ] Confirm existing Lists and Overall Songs remain unaffected.
- [ ] Include this migration in the eventual approved
      Production release.


### Suggestion Manager verification

- [x] Editable suggestion_title column added in Development.
- [x] Manual editing verified through Supabase Table Editor.
- [x] Existing suggestion identifiers preserved.
- [ ] Reconcile any manual Development edits with release data.
- [ ] Complete Song Type search and saved-List QA.
- [ ] Obtain explicit approval before Production deployment.

## Song Themes — Development verified

- [x] Applied `20261022133000_add_song_themes.sql`.
- [x] Applied `20261022133100_seed_song_theme_suggestions.sql`.
- [x] Confirmed nine Song Themes appear under By theme.
- [x] Configured five editorial Featured Themes.
- [x] Configured all nine Themes as Trending-enabled.
- [x] Verified 135 seeded suggestions, 15 per Theme.
- [x] Verified five initial suggestions and shuffle in the
      Songs with the Best Lyrics Theme.
- [x] Verified suggestion text matches search-field text.
- [x] Verified unrestricted Apple Music Song search.
- [x] Verified a themed List can be created, saved,
      published and edited without losing its Theme.
- [ ] Verify activity-based Trending promotion with
      qualifying Development publishing activity.
- [ ] Reconcile manual Development suggestion edits.
- [ ] Obtain explicit approval before Production deployment.

## Podcast Themes — Development verified

- [x] Applied `20261022150000_add_podcast_themes.sql`.
- [x] Applied `20261022150100_seed_podcast_theme_suggestions.sql`.
- [x] Confirmed all nine Podcast Themes appear under By theme.
- [x] Configured five editorial Featured Themes.
- [x] Configured all nine Themes as Trending-enabled.
- [x] Verified 135 seeded suggestions, 15 per Theme.
- [x] Verified five initial suggestions and shuffle in
      Podcasts with the Best Storytelling.
- [x] Verified title-only chips match the search-field text.
- [x] Confirmed Podcast search returns shows, not episodes.
- [x] Confirmed existing Podcast Genres still work.
- [x] Verified creating, saving, publishing and editing a
      themed Podcast List retains its Theme association.
- [ ] Verify activity-based Trending promotion with
      qualifying Development publishing activity.
- [ ] Reconcile manual Development suggestion edits.
- [ ] Obtain explicit approval before Production deployment.

## Video Game Themes — Development verified

- [x] Applied `20261022160000_add_video_game_themes.sql`.
- [x] Applied `20261022160100_seed_video_game_theme_suggestions.sql`.
- [x] Confirmed nine Themes appear under By theme.
- [x] Configured five editorial Featured Themes.
- [x] Configured all nine as Trending-enabled.
- [x] Seeded 135 suggestions, 15 per Theme.
- [x] Verified five suggestions and Shuffle in Best Stories.
- [x] Verified title-only chips match search-field text.
- [x] Confirmed existing game search and Genres work.
- [x] Created, saved, published and edited a themed List.
- [ ] Verify activity-based Trending promotion separately.
- [ ] Reconcile manual Development suggestion edits.
- [ ] Obtain approval before Production deployment.

## Video Game Types — implementation pending

- [ ] Integrate the five Type identifiers with search.
- [ ] Extend IGDB Edge Function gameplay metadata handling.
- [ ] Verify multiplayer and co-op classification accuracy.
- [ ] Verify Open-World filtering against actual IGDB data.
- [ ] Verify all five Types return appropriate games.
- [ ] Verify 15 curated suggestions per Type.
- [ ] Confirm unrestricted searches still work elsewhere.
- [ ] Apply Type migrations to Development.
- [ ] Test save, publish and edit workflows.
- [ ] Reconcile any manual Development suggestion edits.
- [ ] Obtain approval before Production deployment.

## Books — Types and Themes

- [ ] Apply Book option and suggestion migrations to Development only; verify linked project and migration dry run first.
- [ ] Verify five Book Types, nine Themes, five Featured Themes, and all nine Trending-enabled.
- [ ] Verify 15 suggestions per option, five initially visible, Shuffle, and editable Suggestion Manager entries.
- [ ] Verify format-aware searching in all five Types. Start with Graphic Novels & Comics: Batman and Watchmen positive; ordinary prose Batman biographies negative. Test well-known books in other four formats, and note incomplete metadata.
- [ ] Verify unrestricted Theme searches and regression-test existing Book Genres and general search.
- [ ] Test Create, Save, Publish, and Edit; confirm options stay associated with Lists.
- [ ] Test activity-based Trending with the required qualifying user activity.
- [ ] Reconcile any manual Development suggestion edits before Production release.
- [ ] Validate Production migration plan separately; obtain explicit authorization before Production changes.
