<!-- top3-release-2026-12-16-phase2 -->
## December 16 — Franchise requests and campaigns

Production runtime `1.2.0`, verified release tag `production-2026-12-16-phase2` at `b0b15a71bf6a92e7fd018aeee9873d272890c738`, EAS update group `24f2a87b-c59b-4020-bab2-708075171989`. Movie franchise requests, fulfillment and notification campaign support are live. Both installed mobile apps and the Phase 2 Production functionality checks passed. Older-client compatibility, full-audience delivery and dependency remediation remain outstanding.

See [Phase 2 release record](PRODUCTION_RELEASE_2026-12-16_PHASE2.md). Earlier release checkpoints below are historical.
<!-- /top3-release-2026-12-16-phase2 -->

<!-- top3-release-2026-12-16 -->
## December 16, 2026 — Movie franchises

Production runtime `1.2.0`, Git tag `production-2026-12-16` at `0ea4e893367439dcbe7a6500bb231649139d2eee`, EAS update group `90e30dd1-4ba6-4fed-80b3-3741119e9b54`. Both mobile updates published and verified; owner confirmed live franchise functionality. James Bond (25), MCU (38), and Star Wars (13) are active. Four database migrations and the separate 76-movie import completed. Franchise request sending remains disabled. Legacy-client compatibility, dynamic preview artwork and dependency remediation remain outstanding.

See [December 16 release record](PRODUCTION_RELEASE_2026-12-16.md) for deployment IDs, migrations, validation and deferred follow-up.
<!-- /top3-release-2026-12-16 -->

<!-- top3-release-2026-12-13 -->
## December 12–13, 2026 release history

### December 13 — External list sharing

- App runtime 1.2.0; Production Git commit `bfd033774ddd307ba15a14fe8d84017bc57f86cf`; annotated tag `production-2026-12-13`.
- EAS Production channel/branch; update group `4fe0504d-7107-48d2-94ab-e5dace542f5f`; iOS `01a27146-58dd-7f5c-94d5-b94e219c3940`; Android `01a27146-58dd-73db-9842-ba87d7d55414`.
- Website commit `a746814`; website tag `production-2026-12-13`; Cloudflare Worker version `3da74680-778d-4cdd-a71a-722d92a0ef99`.
- Supabase migration `20261213210000_add_public_shared_collection.sql` applied manually to Production and migration history repaired successfully with CLI 2.120.0.
- GitHub Production PR #2 squash merged; required checks, source/environment/baseline validation and both mobile bundle exports passed. EAS publication and post-release baseline checks passed on both platforms.
- Owner confirmed iPhone 15 end-to-end sharing, personalized/third-party previews, webpage and app opening, internal sharing and absence of the unreleased Games feature. Android update published; physical-device testing deferred.
- Production SQL and HTTP checks passed for public, removed and unpublished lists. No private-profile Production sample was returned. Development private-profile checks previously passed.
- Website privacy, support, terms, child safety and homepage returned HTTP 200. Updated privacy policy published December 13. No new native builds or store submissions.

This is the deployed source baseline, not a claim of full cross-platform certification. See [External sharing](EXTERNAL_SHARING.md) and [Production release procedure](PRODUCTION_RELEASE_PROCEDURE.md).

### December 12 — Production recovery and release controls

An earlier sharing fix was published from source that inherited unfinished Games functionality. The corrective release was rebuilt from pre-Games checkpoint `71a3b97`, including the ranking fix `d324706` and sharing fix `4cf9317`. The recovery tag `production-2026-12-12` points to `4cf93171435ca5a42fab0dc5e1411768724b4784`; EAS group `0010d3d6-de7b-4dc2-94e4-7224a6250cd5`, runtime 1.2.0. iPhone verification passed; Android device verification was deferred. Retain the tag. PR #1 (`e4f9f7a`) introduced controlled release scripts and required GitHub validation. PR #2 released external sharing without the unfinished Games feature.

Website rollback checkpoints: pre-sharing release `8d075f43-39f6-4710-9ef3-682eb96f87a1`; updated website with sharing disabled `ebe0e8c3-03b4-4179-9e70-8667eaa0eb0d`. These identify prior deployments, not authorization to roll back. A Worker-only rollback does not revoke direct anonymous database access.
<!-- /top3-release-2026-12-13 -->

CHANGELOG.md

This document records significant milestones in the evolution of Top3.

1.2.0 — November 8, 2026 — Review submissions and Android OTA corrections

**Release state (not a declaration of public availability):** iOS v1.2.0,
build 19, submitted to Apple on November 7 with manual release selected.
Android v1.2.0, versionCode 8, submitted to Google Play Closed testing –
Alpha on November 7. The Android application is not publicly released.
Latest store approval/review states require a fresh check.

Added / improved for the v1.2.0 source and Development environment:

- One-to-one Direct Messaging: mutual-follow eligibility, inbox, read/unread
  state, realtime refresh, private conversations, message reporting, blocking,
  Top 3 sharing into chats and metadata-only push notifications.
- Request a Top 3 with specific request routing, sharing/publishing responses,
  and notifications to the requester.
- Admin-curated movie themes and suggestions, draft publishing, archiving
  and restoring; Home feed campaign banners and their admin preview flow.
- Apple Music artist, album and song search relevance refinements.

Backend and release safeguards:

- Development DM foundation migrations
  `20261107030000_direct_messages_foundation.sql` through
  `20261107060000_dm_production_staging_gate.sql`.
- Guarded Production deployment of the DM schema and supporting push
  function, with authenticated table reads and messaging RPCs deliberately
  restricted pending coordinated activation. Production DM still needs
  a release-ready privileges/security check before normal users or Apple
  reviewers can use the advertised feature.
- The Android 1.2.0 (8) native binary was initially built using the
  `android-production` EAS profile, Production Supabase, OTA channel
  `production` and runtime version `1.2.0`, unintentionally changing the
  backend from the Development setup used by Android 1.1.3 (7).

November 8, 2026 — Android-only over-the-air corrections (no new AAB):

1. `3194343` — Published Android-only, runtime 1.2.0, EAS branch
   `production`, `--environment development`. Restored the Development
   backend for closed testers and made DM available in Development-backed
   release JS. Device confirmed the connection. Update group:
   `41d24d00-88c9-4dac-87ca-b7f4e1caf13b`.
2. `1c57a2e` — Added Android keyboard avoidance to the message composer.
   Android device check confirmed composer/Send visibility above keyboard.
   Update group: `d3a0b690-efcf-40a3-8ce0-d512095faf5b`.
3. `ddd6733` — Enabled `Preview on Home` in Development-backed release
   builds and guarded the preview control with `profile.isAdmin`.
   Samsung confirmed that the button and preview work; preview does not
   send/publish a campaign. Update group:
   `475ca57f-79b5-432e-a1f7-253be55c1312`.

No iOS OTA was published as part of these three Android fixes. Production
Supabase user data was not changed by the OTA updates. Existing closed-test
user content is still isolated in Development; a deliberate reconciliation
is needed before Android public launch. Three November 7 Google-signup
Production accounts were reviewed: zero lists and selected social activity,
no matching Development identities, device origin unresolved, no migration
performed.

Next feature decision: **Group Direct Messaging** is planned but not yet
implemented. Begin with additive Development-only schema and UI, preserving
existing one-to-one DM behaviour and release safeguards.

---

1.1.2 — November 1, 2026 — Store submissions (NOT YET PUBLIC)

Status: iOS 1.1.2 (build 17) was submitted to Apple and is Waiting for
Review, with manual public release selected. Android 1.1.2 (versionCode 6)
was submitted to Google Play Closed testing – Alpha and is In review.
Android uses Development Supabase in closed testing; a separate
Production-connected build is required before a public Android release.

Added / improved in 1.1.2 application source:

• Discover More People: shows up to three suggestions in Discover; conditional
  See all opens a paginated people screen with community search, Follow
  controls, existing-connection status and profile navigation.
• People with Similar Taste: conditional See all for additional ranked Taste
  Matches, percentages, shared-pick context and paged list presentation;
  card text alignment matches Discover.
• Discover tab uses a magnifying glass (search/search-outline) instead of
  compass variants, with the existing navigation behaviour preserved.
• Updated onboarding flows, including Taste Match and first-Top-3 creation.
• Home-screen notification badges follow visible unread notifications;
  push payloads include the recipient's count and exclude blocked actors.
• Administrator Delete Draft with confirmation, draft-only authorization,
  and removal from Manage after successful deletion.
• Apple Music search/ranking/genre refinements aligned to Production.
• Scheduled broadcast announcements are saved in-app before push delivery;
  original canary and full-audience restrictions remain in place.

Deployment and validation notes:

• Development and Production matched on 79 migration version identifiers at
  the November 1 audit. This was not a comprehensive object-by-object schema check.
• Relevant updated Edge Functions were backed up and verified after guarded
  Production deployments. Production full-audience broadcast delivery is OFF.
• Development draft deletion passed a focused functional check. Repeated
  app-side TypeScript checks passed. New badge and onboarding experiences
  have not been claimed fully device-verified on the submitted binaries.
• These notes describe the source/build submitted for review, NOT a published
  store release. See RELEASE_1_1_2_STATUS.md for IDs and pending gates.

---

October 25, 2026 — Defer signed-in list creation until first selection (Development)

DEFER_LIST_CREATION_UNTIL_FIRST_ITEM_20261025: Selecting Overall, a Genre, a Type
or a Theme opens a temporary list screen, without writing an empty Supabase
collection. The first ranking selection creates the list with that item in a
single database insert. Leaving an untouched screen creates no draft.
Existing drafts/published lists, onboarding handoff and later edits are unchanged.
The collection URL is updated to the saved list ID. iOS first-item saving and empty-list navigation checks passed October 28, 2026. Android device QA remains pending. No schema migration or native build required.

October 25, 2026 — Create yours feed shortcut (Development; device QA pending)

CREATE_YOURS_FEED_ACTION_20261025: Shared Top3 feed cards now show a
Create yours action at bottom-right, using a vector list-plus icon.
It forwards category, genre/Type or Theme
to the existing Create flow, never copying somebody else's ranked items.
Existing owned lists are resumed rather than duplicated, following current
Create behaviour. Legacy or missing taxonomy options remain available for
manual selection. iOS Create Similar List, back-navigation and first-item saving checks passed October 28, 2026. Android device QA remains pending.
No database migration or native build is required for this change.

v3.5 --- Post-Launch Features, Android Development & Soundtracks

Development checkpoint: October 21, 2026

Status: Committed development milestone. Not an App Store or Google Play
publication.

This checkpoint records significant application, backend, design, and
documentation work completed after the October 5 infrastructure separation.

The production iOS application remains live. The initial public Android
release is still pending. Completed development work must not be assumed
to be deployed to Production or included in a published app binary.

Added

Theme Trending — Development calculation validated (October 21, 2026)

Connected Trending to active, server-driven Themes
across categories, including Albums and Artists.

Removed the requirement for three different Themes
to qualify before Trending can appear.

Preserved the three-unique-creator threshold and
30-day activity window.

Added a seven-day unique-creator tiebreaker.

Separated Trending activity retrieval from the Feed,
using lightweight, paginated published-List queries.

Passed eight controlled ranking tests and a 1,203-record
pagination test without modifying community data.

Live end-to-end promotion and future server-side
aggregation remain outstanding.

Album Themes — Development validated (October 21, 2026)

Added nine subjective Album Themes, with five editorial
Featured defaults and all nine eligible for Trending.

Extended the existing category-specific Featured/Trending
selection with editorial fallback.

Added 135 curated Album search suggestions, 15 per Theme.

Used a follow-up migration to replace one song-only
suggestion with a searchable album.

Preserved unrestricted Apple Music album search.

Passed eight in-app tests covering Featured, Browse,
suggestions, shuffling, search, ranking, saving and
regressions.

Documented the Overall-vs-Theme distinction and hybrid
Featured discovery as permanent product decisions.

Qualified Trending promotion, full editing regression
and Production deployment remain pending.

Live Albums — Development validated (October 21, 2026)

Added Live Albums as the third initial Album Type,
alongside Soundtracks and Compilations.

Implemented live title/genre search filtering before
final result ranking and limiting.

Added 20 curated Live Albums search prompts.

Applied the Live Albums Type and suggestion migrations
to Development.

Deployed the updated apple-music-search Edge Function
to Development.

Verified Development Type and suggestion records,
sampled live search behaviour, and Album regressions.

Passed all seven in-app tests, including Create,
suggestions, searching, ranking, saving and editing.

Empty-result messaging verification remains open.

Production backend promotion and app-store releases
remain pending.

Compilation Albums — Development validated (October 21, 2026)

Added Compilations as an Album Type with 20 curated
search suggestions.

Preserved Apple Music isCompilation metadata through
the album search pipeline.

Filtered Compilation results before ranking and limiting.

Excluded identifiable Soundtracks from Compilations while
preserving general Album and dedicated Soundtracks searches.

Applied both Compilations database migrations to Development.

Deployed and tested apple-music-search in Development.

Verified all 20 suggestions and passed nine in-app tests
covering Create, suggestions, search, ranking, saving,
publishing, editing, and existing Album functionality.

Confirmed Greatest Hits and Motown compilation results,
and verified that Pulp Fiction and Guardians of the Galaxy
soundtracks were excluded from Compilations.

Dedicated empty-result messaging verification remains open.

Production database promotion, Edge Function deployment,
and app-store releases remain pending.

Server-Driven Create Flow & Types / Themes

Expanded the Create flow with server-driven collection options and
more structured Type and Theme selections.

Expanded Artist themes with curated suggestions for eras, moods,
personal experiences, live performances, and careers.

Added chart-based Artist suggestions and supporting database seeds.

Documented the distinction between Types and Themes in
docs/types-and-themes.md.

Standardized Type and Theme selection-card subtitles.

Representative commits:
73a5afe, 691d1c1, 01f2656, c0abe64, 4348020,
95d895a, 67d93a0, 5840c68, f1e6404.

Musician Catalogue & Discovery

Expanded the musician catalogue and standardized role labels.

Added curated musician suggestions and editorial controls.

Improved musician identity resolution, verified band associations,
audio previews, attribution, and catalogue auditing.

Added musician suggestion review notifications.

Added further verified Apple Music artist connections and
supporting audit tools and datasets.

Representative commits:
58f08fc, 052e210, 192f65a, c1f1c04, 57a1c21,
1ff5f7d, 0ede72e, f656fe4, 4c6c88f, f09f3f0.

Notification Administration

Added administration tools for push notification composition,
destination selection, drafts, scheduling, and campaign history.

Added campaign delivery feedback and notification-status reporting.

Improved notification navigation, including cold-start handling.

Added a secured worker for scheduled test notifications.

Representative commits:
35c9f9f, 4725efa, 571ede2, ea6876a,
0735739, 2270c21, 6413f9e.

Comments & Social

Added schema and notification migrations supporting comment replies.

Added comment editing support.

Improved social notification navigation and Android comments-sheet
dismissal behaviour.

Representative commits:
39397c7, 10409d4, 1346bc2, bc09f08.

Android Platform Development

Configured the Android application and notification artwork.

Added shared dependencies and platform-specific improvements
needed for iOS and Android support.

Refined Android authentication, email handling, keyboard behaviour,
system navigation areas, and bottom-sheet presentation.

Removed the unnecessary Android microphone permission.

Android production readiness, final native assets, testing, and
Google Play publication remain outstanding release tasks.

Representative commits:
0f06f69, c4364aa, 001b0c3, 37c6c07,
5882fe0, e4be3e1.

Improved

Navigation, Layout & Shared Interface

Introduced floating navigation and scroll-responsive headers.

Refined bottom-tab contrast, shared controls, artwork sizing,
rank alignment, and Saved screen presentation.

Improved scrolling, navigation, and safe-area handling across
Search, Discover, Category Feed, Create, Published Top 3,
Collection, Profile, Settings, Social, Taste Match, and Notifications.

Refined onboarding artwork, category cards, account-form scrolling,
and media preview positioning.

Removed ratings from search results and improved curated book artwork.

Representative commits:
5f36226, bae3c63, b0897ab, 4e7b7d8,
1e155cb, b4c5be3, 186c570, 4a9448c,
1343b8a, fab92e4, 800dabf, 91a050b,
df23439, 73164f4.

Analytics & Privacy

Added platform and operating-system tracking in Amplitude.

Aligned the in-app Privacy Policy with the public website.

Representative commits:
3ddaab7, 88a3ddf.

Album Soundtracks

Moved Soundtracks from Album Genres to Album Types.

Added the Soundtracks Type through migration
20261020203848_add_album_soundtracks_type.sql.

Added 20 curated Soundtracks search suggestions through migration
20261021121008_seed_album_soundtracks_suggestions.sql.

Applied both migrations to Development.

Added Soundtracks-specific filtering of Apple Music album results.

Updated search suggestions to use the Soundtracks-specific
curated set instead of generic Album suggestions.

Fixed the shared search input to handle long search queries
within a single-line horizontal viewport.

Verified the new suggestion behaviour and iOS search field.

The production migration of existing Soundtrack lists and any
other outstanding backend promotion remain release requirements.

Representative commits:
8d7402c, 76d4836.

Release Documentation

Created docs/RELEASE_CHECKLIST.md to track outstanding
production promotions, native build requirements, store
submissions, device regression, and post-release verification.

Preserved docs/V1_LAUNCH_BLOCKERS.md as the historical
original iOS launch checklist.

Updated the documentation index and October 21 current-state
checkpoint.

Representative commits:
eca4cda, af67e7c.

Verification & Release Status

Development and Production continue to use separate Supabase
and Amplitude environments.

The October 21 development checkpoint is recorded on main.
Release promotion must verify the actual Production database,
Edge Functions, configuration, and published binary separately.

The release-specific requirements are maintained in
docs/RELEASE_CHECKLIST.md.

No additional Production database promotion, iOS App Store
publication, or Android Google Play publication is implied
by this changelog entry.

---

v3.4 --- Development & Production Environment Separation

Released: October 5, 2026

This checkpoint separates routine Top3 development from the live Production
backend and analytics environments.

Development now has dedicated Supabase and Amplitude environments for test
users, data, authentication, Storage, push notifications, Edge Functions, and
analytics while Production remains isolated for live users.

Added

Development Supabase Environment

Created the dedicated Top3 - Dev Supabase project.

Configured local development and EAS development to use the Development
Supabase project.

Linked the Supabase CLI to Development for normal backend development work.

Mirrored the eight active application Edge Functions into Development:

- apple-music-search
- video-game-search
- apple-auth-token
- delete-account
- moderation
- repair-collection-artwork
- youtube-video-status
- send-push-notification

Development Authentication & Storage

Configured Email, Apple, and Google authentication in Development.

Added Development-specific Sign in with Apple and Apple Music signing
credentials while keeping private key material server-side.

Created the Development avatars Storage bucket with the same public access,
file-size, MIME-type, and user-scoped policy contract used by the application.

Development Analytics

Created the Top3 - Dev Amplitude project.

Configured local development and EAS development to send analytics to
Development rather than Production.

Added environment-aware account-deletion behaviour through
AMPLITUDE_DELETE_FROM_ORG and configured Development to avoid organization-wide
Amplitude deletion during test-account cleanup.

Environment-Neutral Push Delivery

Added migration 20261003161535_add_push_notification_webhook.sql.

Development push delivery now uses a Postgres trigger, Supabase Vault, pg_net,
and the send-push-notification Edge Function rather than a hard-coded
Production project URL.

The Development trigger reads project_url and push_notification_webhook from
Vault.

Configured send-push-notification so database-triggered requests can reach the
function while the function validates the dedicated named webhook secret.

Production retains its established push configuration until the Vault-backed
migration is intentionally promoted with compatible Production configuration in
place.

Improved

Environment Safety

Removed the Production-specific push webhook definition from the fresh-schema
baseline so new environments do not inherit a hard-coded Production endpoint.

Established Development as the normal target for local Supabase CLI work.

Production database pushes, Edge Function deployments, secret changes, Auth
changes, Storage changes, and analytics changes now require an intentional
promotion step.

Added .env.example with safe placeholders and guidance separating client-safe
EXPO_PUBLIC_* values from privileged server-side configuration.

Verified

Verified Development migration history matches the tracked migration set.

Verified all eight active Edge Functions are active in Development.

Verified native Sign in with Apple in Development.

Verified native Google Sign-In in Development.

Verified Email signup and confirmation in Development.

Verified Apple refresh-token persistence in Development.

Verified avatar upload and persistence in Development Storage.

Verified Apple Music search through the Development Edge Function.

Verified Development Expo push-token registration.

Verified end-to-end Development push delivery from notification insert through
Vault, pg_net, the Edge Function, Expo Push Service, and a physical iPhone.

Verified fresh analytics events arrive in Top3 - Dev rather than Production.

Verified TypeScript passes after the infrastructure changes.

Checkpoint

Committed d70def4 --- Separate dev Supabase infrastructure.

Committed eedba15 --- Add development environment template.

Production backend data and configuration were intentionally left unchanged
during the Development-environment setup.

The active Movie Themes / Search / Discover work remains outside this
checkpoint and will be documented after that feature set is completed, tested,
and committed.

v3.3 --- Dark Mode, Podcasts & Discover Integration

Released: September 16, 2026

This checkpoint records the completed dark-mode architecture, inverted
preview-sheet theming, restored onboarding presentation, Podcasts support,
and Discover search / card refinements on feature/dark-mode.

Production iOS Build 8 remains the current TestFlight release candidate.
The changes in this checkpoint are verified post-Build-8 application work
and are not yet represented by a new TestFlight build. Build 9 has not
been created.

Added

System-Aware Dark Mode

Added system-aware light / dark appearance across the active application
using shared semantic colour roles from hooks/use-app-colors.ts.

Added components/app-text.tsx as the shared semantic text layer for the
active dark-mode migration.

Configured the application to follow the device appearance automatically.

Preview Theme Architecture

Added hooks/use-preview-sheet-colors.ts as the shared source of truth for
preview-sheet colours.

Book, trailer, and audio preview sheets intentionally invert the
surrounding application theme:

App Light → Preview Dark

App Dark → Preview Light

Trailer video itself remains black.

Podcasts

Added Podcasts as an active Top3 category.

Added providers/podcasts.ts for Apple Podcasts search, suggestions, chart
data, show links, and on-demand episode preview lookup.

Podcast search and suggestions use Apple's public iTunes Search / Lookup
APIs and Apple Podcasts chart feed.

Added podcast-specific Top3Item metadata, including Apple podcast IDs and
Apple Podcasts URLs.

Added square 64 × 64 artwork rules for Podcasts.

Extended the shared AudioPreviewProvider to support Apple Podcasts episode
audio in addition to Apple Music previews.

Renamed the shared Apple Music preview presentation to
components/audio-preview-sheet.tsx and expanded it to support both Apple
Music and Apple Podcasts.

Added provider-aware external destination handling from the shared audio
preview sheet.

Improved

Authentication Presentation

Refined Apple, Google, and Email provider-choice presentation so Sign In
and Create Account share the same authentication-button system.

Preserved the existing Apple, Google, and Email authentication services and
account-creation logic.

Onboarding

Restored the intended native splash → onboarding handoff after the
dark-mode migration.

The onboarding icon is rendered within the intro stage, remains stationary
during the first intro presentation, and fades out with the intro before
category selection appears.

Changed onboarding category generation so categories are derived directly
from TOP3_CATEGORIES and sorted alphabetically.

New categories therefore appear in onboarding automatically without a
separate manually maintained category-order list.

Discover Search

Improved Discover matching for categories and topics / genres, including
the restored Podcasts category.

Updated Discover category search results to use the shared
DiscoverListCard component.

Updated Discover genre search results to use the shared
DiscoverListCard component.

Search-result cards now use the same presentation as the corresponding
Discover suggestion / trending cards instead of maintaining separate
search-only styles.

Media Presentation

Preserved the existing one-at-a-time shared audio-preview architecture
while extending it to Podcasts.

Preserved cross-media coordination so trailer playback and audio previews
do not compete.

Verified

Verified the onboarding category screen on a physical iPhone.

Verified Podcasts create, search, add, and preview flow on a physical
iPhone.

Verified the Apple Podcasts external action opens the correct show on a
physical iPhone.

Verified Discover search for Podcasts and related genres on a physical
iPhone.

Verified Discover search-result cards match the shared suggestion-card
presentation.

Verified the intended inverted preview-sheet theme behaviour.

Verified npm run typecheck passes after the completed integration.

Checkpoint

Committed and pushed c5362d8 --- Add dark mode and inverted preview themes.

Committed and pushed dca2bab --- Refine auth buttons and restore onboarding
flow.

Committed and pushed 6b2acfa --- Add podcast category and previews.

Committed and pushed ccee6d7 --- Improve Discover search matching.

Committed and pushed 92106eb --- Unify Discover search result cards.

Release-Candidate State

Production iOS Build 8 remains the current TestFlight release candidate.

Build 8 does not contain the five feature/dark-mode commits recorded in
this checkpoint.

Build 9 has not been created. The current documentation and regression
checkpoint should be completed before deciding whether a replacement
TestFlight build is required.

Documentation

Updated CURRENT_STATE.md for the September 16 feature/dark-mode checkpoint.

Updated ARCHITECTURE.md to document semantic dark-mode ownership, the
authoritative category registry, Podcasts, shared media-preview ownership,
Discover component reuse, and the current scalability / backend boundaries.

v3.2 --- V1 Launch Infrastructure & Final Polish

Released: September 10, 2026

This checkpoint records the final V1 launch-preparation work completed after
the September 1 push-notification milestone. Production Build 6 remains the
current TestFlight release candidate, while the main branch now contains two
small, verified post-Build-6 fixes that are being held for a possible
consolidated Build 7.

Added

Production Website & Authentication Bridge

Launched the production Top 3 website at top3taste.com.

Added the branded HTTPS email-confirmation callback at:

https://top3taste.com/auth-callback/

The confirmation flow now verifies the signup through Supabase, redirects to
the branded Top 3 callback page, and opens the installed app only after the
user taps Open Top 3.

Custom Authentication Email Infrastructure

Configured Supabase custom SMTP through Resend using the verified
email.top3taste.com sending domain.

Installed branded Top 3 email templates for:

Account confirmation

Password reset

Password-changed security notification

The account-confirmation email and branded web callback flow were verified
end-to-end. Password reset continues to use the existing app recovery
deep-link flow.

Email Domain Typo Suggestions

Added conservative common-domain typo suggestions to email signup.

High-confidence mistakes such as gmail.con can now trigger a Top 3 ActionSheet
that offers the likely correction while preserving the user's ability to keep
the address they entered.

Improved

Search Audio Preview Keyboard Behaviour

Updated the Search audio-preview control so tapping Play or Pause dismisses
the iOS keyboard before toggling Apple Music preview playback.

This aligns audio-preview interaction with the existing trailer behaviour,
where trailer playback dismisses the keyboard before opening the player.

Verified

Verified the email-domain typo suggestion flow on a physical iPhone.

Verified the Search audio-preview keyboard-dismiss behaviour on a physical
iPhone.

Verified npm run typecheck passes after both app-side changes.

Verified the production account-confirmation path from email → Supabase
verification → branded web callback → Open Top 3 → app auth callback.

Checkpoint

Committed and pushed 150726b --- Add email domain typo suggestions.

Committed and pushed fa8353a --- Dismiss keyboard when playing audio previews.

Release-Candidate State

Production iOS Build 6, version 1.0.0 build number 6, remains the current
TestFlight release candidate.

Build 6 does not contain commits 150726b or fa8353a.

Build 7 is intentionally being held until the remaining launch-critical checks
are complete so any additional required fixes can be consolidated into one
replacement release candidate.

Documentation

Updated CURRENT_STATE.md to version 3.1 and recorded fa8353a as the latest
verified application checkpoint.

Recorded the production website, branded auth callback, Resend/Supabase email
configuration, and the two post-Build-6 app fixes as part of the current V1
launch-readiness state.

v3.1 --- Push Notifications

Released: September 1, 2026

This release completes Top3's V1 push-notification system for Likes,
Comments, and Follows. Existing Supabase notification events now drive
device push delivery through a Database Webhook and Edge Function, while
notification permission, token lifecycle, tap routing, and social-state
refresh behavior are integrated into the application experience.

Added

Push Notification Delivery

Added Expo Notifications and Expo Push Service integration.

Added the push_tokens Supabase table for authenticated device-token
persistence.

Added server-side register_push_token handling so a device token can
be safely reassigned when the same physical device signs into a
different Top3 account.

Added the send-push-notification Supabase Edge Function.

Added a Database Webhook on public.notifications INSERT events so the
existing notification system remains the authoritative event source for
push delivery.

Added push delivery for:

Likes

Comments

Follows

Notification Permission UX

Added an intentional notification-permission step to onboarding.

Added a Notifications switch in Settings.

Enabling notifications requests permission when required and registers
the device token.

Disabling notifications removes the registered token.

Returning to the app refreshes notification-permission state so Settings
reflects changes made in iOS Settings.

Notification Tap Routing

Added notification-response handling at the application root.

Like and Comment pushes open the relevant Published Top 3 List.

Follow pushes open the actor's public profile.

Added handling for notification responses received while the app is
running as well as the most recent response used to launch / resume the
app.

Improved

Push Token Lifecycle

Authenticated sign-in synchronizes an already-authorized device token
with the active account.

Account switching safely reassigns the same Expo push token to the newly
authenticated user.

Sign-out removes the current device token.

Verified independent token registration across two physical devices.

Social State After Push Navigation

Like state now refreshes when Top3 becomes active so a List opened from
a push reflects the current Like state.

Comment state now refreshes when Top3 becomes active so a List opened
from a push reflects current comments and counts.

Comment profile enrichment now preserves uploaded author avatars.

Repeat Social Actions

Removed notifications_unique_like_idx.

Removed notifications_unique_follow_idx.

Historical notification rows no longer permanently suppress a legitimate
unlike → relike or unfollow → refollow event.

Duplicate active Like and Follow relationships remain governed by their
underlying relationship tables.

Security

Created a dedicated Supabase secret key named
push_notification_webhook for Database Webhook authentication.

Updated send-push-notification to require the named secret using:

auth: "secret"

Verified push delivery using the replacement dedicated key.

Revoked the previously exposed secret key after successful verification.

No secret-key value is stored in application code or documentation.

Verified

Verified direct Expo push delivery to a physical iPhone.

Verified Like push delivery end-to-end.

Verified Comment push delivery end-to-end.

Verified Follow push delivery end-to-end.

Verified Like notification taps open the correct published List with
current Like state.

Verified Comment notification taps open the correct published List with
current comment state and avatar presentation.

Verified Follow notification taps open the correct public profile.

Verified unlike → relike generates a new notification and push.

Verified unfollow → refollow generates a new notification and push.

Verified token reassignment between accounts on the same physical
device.

Verified sign-out removes the registered token.

Verified two physical devices maintain independent push tokens.

Verified the dedicated push_notification_webhook key authenticates the
Database Webhook successfully after the previous key was revoked.

Verified npm run typecheck passes.

Checkpoint

Committed and pushed 101e8cb --- Add push notifications and refine
onboarding.

Committed and pushed 7759102 --- Use dedicated webhook secret for push
notifications.

Documentation

Updated CURRENT_STATE.md to version 3.0 and recorded 7759102 as the
last verified application checkpoint.

Recorded the completed push architecture, token lifecycle, notification
permission UX, tap routing, relike / refollow behavior, social-state
refreshes, and dedicated webhook authentication.

v3.0 --- UI System & Onboarding Polish

Released: August 30, 2026

This release completes a broad visual-consistency pass across the active
Top3 UI and refines the startup / first-use presentation. Shared
semantic typography and colour roles are applied across the reviewed
screens and components, avatar presentation is centralized, and the
native splash now hands off cleanly into the branded onboarding
experience.

Added

Shared Avatar Presentation

Added the shared UserAvatar component as the standard Top3 avatar
presentation for reviewed profile, social, feed, and related surfaces.

Added the production splash wordmark asset used by the refined startup /
onboarding presentation.

Added the shared loading-screen presentation used during the branded
startup handoff.

Improved

Typography Standardization

Completed an application-wide audit of active text styles across app and
components.

Expanded and applied constants/typography.ts as the semantic source of
truth for major headings, section titles, card titles, body copy,
labels, form labels, metadata, captions, actions, and badge text.

Preserved intentionally specialized typography and glyph sizing where no
shared semantic token is an appropriate visual match.

Colour & Control Consistency

Clarified semantic colour usage so the main action colour and Top3
accent colour have distinct roles.

Continued standardization of shared controls, including buttons, chips,
segmented controls, headers, search inputs, cards, comments, profile
controls, and secondary actions.

Onboarding & Startup Polish

Refined the native splash → onboarding transition so the branded
onboarding state is already present behind the splash and the previous
white-flash / generic-loading interruption is avoided.

Aligned the splash icon and wordmark production assets with the first
onboarding presentation.

Refined staged fade-in timing for onboarding copy and actions while
keeping the Top3 wordmark visually stable.

Authentication Presentation

Standardized reviewed authentication screens and forms on the shared
typography and control system while preserving provider-specific
requirements.

Verified

Verified npm run typecheck passes after the completed UI-system and
onboarding standardization.

Completed a final active-UI typography audit and reviewed the remaining
intentional local font sizes.

Checkpoint

Committed and pushed 900bc0b --- Standardize UI system and refine
onboarding.

Documentation

Updated CURRENT_STATE.md to version 2.9.

Updated ROADMAP.md to version 2.7.

Recorded the completed active-UI typography audit, semantic colour /
control consistency, shared avatar presentation, and refined splash /
onboarding handoff as completed V1 polish foundations.

v2.9 --- Blocked-User Filtering & Popup Standardization

Released: August 25, 2026

This release completes two V1 launch-readiness workstreams: consistent
blocked-user filtering across Top3 and the application-wide popup
review. Blocked relationships are now respected across relevant product
surfaces, and reviewed native alerts have been standardized on the
shared Top3 ActionSheet experience.

Added

Blocked-User Filtering

Applied blocked-user filtering across Top3 so blocked relationships are
respected consistently across relevant content, list / ranking, social
discovery, Taste Match, notification, and profile surfaces.

Improved

Popup Standardization

Completed the V1 popup review across app, components, context, and
services.

Converted reviewed confirmation, destructive, success, error,
validation, authentication, collection, reporting, and moderation popup
flows to the shared Top3 ActionSheet pattern.

Removed remaining native Alert.alert usage from the audited application
directories.

Verified

Verified npm run typecheck passes after blocked-user filtering.

Verified npm run typecheck passes after the completed popup
standardization.

Verified the final project-wide Alert.alert audit returns zero matches
across app, components, context, and services.

Checkpoint

Committed and pushed 61ef627 --- Apply blocked user filtering across
Top3.

Committed and pushed c3d3b7f --- Standardize popups with Top3 action
sheets.

Documentation

Updated CURRENT_STATE.md to version 2.8.

Updated ROADMAP.md to version 2.6.

Recorded blocked-user filtering and popup standardization as completed
V1 launch-readiness foundations.

Unlike CURRENT_STATE.md, which describes the application's current
implementation, this document captures the major architectural and
product milestones that shaped the application over time.

v2.8 --- Apple Account Lifecycle & Authorization Revocation

Released: August 24, 2026

This release completes Top3's Sign in with Apple account-lifecycle
support. Apple authorization codes are now exchanged server-side for
refresh tokens, the tokens are stored in protected Supabase
infrastructure, and Apple authorization is revoked before an
Apple-authenticated Top3 account is permanently deleted.

Added

Apple Authorization Token Capture

Added the authenticated apple-auth-token Supabase Edge Function.

After successful native Sign in with Apple, Top3 sends the Apple
authorization code to the Edge Function.

The Edge Function generates the Apple client secret server-side and
exchanges the authorization code with Apple for a refresh token.

Added protected apple_auth_tokens persistence keyed by the authenticated
Supabase user ID.

Apple credentials required for the exchange --- Team ID, Key ID, Client
ID, and private signing key --- are stored only as Supabase Edge
Function secrets and are not exposed to the mobile client.

Apple Authorization Revocation

Extended the permanent delete-account Supabase Edge Function to detect a
stored Apple refresh token for the authenticated user.

Before deleting the Supabase Auth user, delete-account now generates the
required Apple client secret and submits the stored refresh token to
Apple's authorization revocation endpoint.

Apple revocation failure stops account deletion rather than silently
deleting the Top3 account while leaving the Apple authorization active.

Improved

Sign in with Apple

Updated the Apple authentication flow so the authorization code returned
by the native Apple credential is captured and sent to the server-side
apple-auth-token function after successful Supabase sign-in.

Preserved the existing native Apple identity-token exchange, session
handling, name-metadata preservation, and onboarding behavior.

Account Deletion

Preserved the existing Settings → delete-account flow and local
onboarding / welcome reset after successful deletion.

Apple-authenticated accounts now complete Apple authorization revocation
as part of the permanent deletion transaction before the Supabase Auth
user is removed.

Security

Kept Apple private-key material and client-secret generation entirely
server-side.

Stored Apple refresh tokens in protected Supabase data rather than
client storage.

Temporary Verification Infrastructure

Added a temporary apple-auth-revoke-test Edge Function and Settings test
action solely to verify Apple revocation end-to-end.

Removed the temporary deployed apple-auth-revoke-test function, local
function folder, and Settings test UI after successful verification.

Verified

Verified Apple authorization-code exchange produces a valid Apple
refresh token.

Verified the Apple refresh token is stored successfully for the
authenticated Supabase user.

Verified Apple authorization revocation succeeds end-to-end.

Verified the permanent delete-account implementation uses the same
verified Apple revocation path.

Verified the temporary revocation test infrastructure was removed after
validation.

Re-authorized the admin Apple account after revocation testing and
confirmed a fresh Apple refresh token was stored successfully.

Verified deno check passes for apple-auth-token.

Verified deno check passes for delete-account.

Verified npm run typecheck passes.

Checkpoint

Committed and pushed e285efc containing the completed Apple
account-lifecycle implementation and verification cleanup.

Committed and pushed f8c62c3 --- Ignore local privacy audit artifacts.

Verified the working tree is clean after the completed checkpoint.

Documentation

Updated CURRENT_STATE.md to version 2.7.

Recorded Apple authorization-code capture, protected refresh-token
storage, server-side Apple credential handling, and authorization
revocation before account deletion as completed authentication
foundations.

Recorded the temporary revocation verification infrastructure as removed
after successful end-to-end testing.

v2.7 --- Sharing, Deep Links & V1 Analytics

Released: August 22, 2026

This release completes Top3's current V1 sharing and product-analytics
foundation. Users can share individual published Lists and community
Overall rankings, shared public content can be opened while signed out,
and Amplitude now records successful shares with source attribution.

Added

Published List Sharing

Added native sharing for individual published Lists from the Home Feed.

Added native sharing for individual published Lists from Profile.

Added native sharing for individual published Lists from Category Feed.

Added native sharing from the Published Top 3 detail screen.

Overall Ranking Sharing

Added native sharing for community Overall rankings from Category Feed.

Added deep-link parameters that identify the category, topic, and
Overall view so a shared Overall link opens the intended ranking rather
than only landing on the Lists tab.

Signed-Out Shared Content

Added restricted Supabase anonymous SELECT access for collections that
are published and not removed.

This allows recipients with Top3 installed to open shared public
published content without first signing into a Top3 account.

Drafts, removed collections, and authenticated write operations remain
protected.

Product Analytics

Completed the currently scoped V1 Amplitude analytics implementation.

Added collection_shared tracking for successful native share actions.

Added share-source attribution for:

feed

profile

category_feed

published_detail

overall

Improved

Share Analytics Accuracy

collection_shared is recorded only when React Native reports a completed
native share action.

Dismissing the iOS Share Sheet does not record collection_shared.

Deep-Link Behaviour

Verified published List links continue to route to the Published Top 3
destination.

Verified Overall ranking links route to Category Feed with the Overall
view active.

Known Limitation

Top3 sharing currently uses the custom top3:// URL scheme.

Universal Links / HTTPS web fallback remains deferred until the
production Top3 domain is confirmed.

Recipients without Top3 installed therefore do not yet have the intended
public web fallback experience.

Verified

Verified individual published List sharing on device.

Verified Overall ranking sharing on device.

Verified a shared Overall link opens the intended Overall ranking.

Verified shared published public content can be opened while logged out.

Verified anonymous database access remains limited to published,
non-removed collections.

Verified completed shares produce collection_shared in Amplitude Live
Events.

Verified dismissing the iOS Share Sheet does not produce a false
collection_shared event.

Verified source attribution in Amplitude for feed, profile,
category_feed, published_detail, and overall.

Verified npm run typecheck passes after each sharing and analytics
source change.

Documentation

Updated CURRENT_STATE.md to version 2.6.

Updated ROADMAP.md to version 2.4.

Recorded sharing, deep-link access, signed-out public viewing, and the
current V1 analytics scope as completed foundations.

Recorded Universal Links / HTTPS web fallback as deferred until the
production Top3 domain is confirmed.

v2.6 --- V1 Prohibited-Content Filtering

Released: August 21, 2026

This release adds Top3's V1 automated prohibited-content filtering layer
for comments and free-form profile fields. Enforcement is server-side in
Supabase, uses a deliberately conservative production hard-block list,
and preserves the established Top3 user experience for expected
moderation rejections.

Added

Prohibited-Content Filtering

Added server-side prohibited-content enforcement for comments.

Added server-side prohibited-content enforcement for profile display
name, username, and bio.

Added the shared content_filter_terms table as the production source of
truth for hard-blocked terms and phrases.

Loaded a conservative 49-term V1 production hard-block list focused on
high-confidence severe content while avoiding ordinary profanity and
broad, context-dependent language that could create unnecessary false
positives.

Added contains_blocked_content(text) to normalize user-generated text
and perform whole-term / phrase matching.

Improved

Normalization & Matching

Prohibited-content checks normalize case and punctuation before matching
so straightforward formatting variations do not bypass the filter.

Matching avoids unsafe raw-substring behaviour so legitimate
entertainment titles and words are not rejected merely because they
contain a shorter blocked sequence.

Moderation Error Handling

Expected prohibited-content rejections use the established Top3-styled
ActionSheet experience rather than native alerts or development error
overlays.

Rejected user input remains available so the user can correct it rather
than having to re-enter the complete comment or profile field.

Published Top 3 Comments

Consolidated Published Top 3 onto the shared CommentsSheet experience.

Removed the separate inline comments section and bottom composer from
the Published Top 3 screen.

The comment icon now opens CommentsSheet consistently with other list
surfaces.

Removed

Temporary Filter Test Term

Removed the temporary top3filtertest proof-of-concept term after the
production filtering path was verified.

Verified

Verified normal text is accepted by the database filter.

Verified direct prohibited threats are rejected.

Verified uppercase and punctuation variations are rejected after
normalization.

Verified prohibited phrases embedded in surrounding text are rejected.

Verified the legitimate entertainment title "Kill Bill" remains
accepted.

Verified on iPhone that a prohibited comment is not published.

Verified the Top3-styled "Comment not posted" ActionSheet appears for a
rejected comment.

Verified the typed comment remains in the composer for correction after
rejection.

Verified no native alert or Expo development error overlay appears for
the expected moderation rejection.

Verified prohibited-content rejection for profile display name.

Verified prohibited-content rejection for username.

Verified prohibited-content rejection for bio.

Verified npm run typecheck passes after the completed client-side
moderation handling.

Documentation

Updated CURRENT_STATE.md to version 2.5.

Recorded V1 prohibited-content filtering as implemented and verified for
comments and free-form profile fields.

Recorded the 49-term production hard-block list and normalized
whole-term / phrase matching architecture.

Recorded the shared Top3-styled rejection experience and
input-preservation behaviour.

Recorded Published Top 3's use of the shared CommentsSheet.

v2.5 --- Moderation Removal & V1 Scalability Decision

Released: August 20, 2026

This release completes Top3's reported-content removal flow, improves
creator-side synchronization when moderation removes a published list,
and documents the architectural decision to prioritize V1 App Store
launch before migrating the Feed to its long-term large-scale
architecture.

Added

Moderation Removal Events

Added the moderation_content_removals event table as the creator-scoped
Realtime source for moderation removals.

Enabled Row Level Security on moderation_content_removals.

Added authenticated SELECT access restricted to rows where user_id =
auth.uid().

Added a user-scoped Realtime subscription for moderation removal INSERT
events.

Database Scalability Foundation

Added collections_published_feed_idx, a partial index for published,
non-removed collections using published_at DESC, user_id, and id.

The index is intended to support the future cursor-paginated Feed path
without indexing drafts or removed collections.

Improved

Moderation

Completed and verified the moderator Remove Content action for reported
lists.

Removed collections are excluded from normal collection and
published-post queries through removed_at filtering.

Updated creator-side state handling so a collection removed by
moderation is evicted from the authenticated user's local lists and its
corresponding post is removed from local post state.

Clears currentListId when the moderated collection is the active
collection, preventing removed content from remaining available through
stale Create state.

Realtime Architecture

Updated the shared Supabase Realtime helper so Postgres change payloads
are passed to subscribers.

Top3Provider can now react directly to the affected moderation-removal
row rather than reloading the complete collections dataset.

The moderation removal subscription is filtered server-side to the
authenticated user's user_id, avoiding global moderation-event fan-out
to clients.

Feed Scalability Review

Reviewed the current personalized Feed architecture.

Confirmed that the V1 Feed currently retrieves the complete
published-post dataset, hydrates posts client-side where required, and
builds followed-user and Taste Match personalization on the client.

Confirmed that Taste Match recommendation generation currently operates
over the available published-post dataset and groups posts by author
before calculating matches.

Decided to retain this architecture for initial V1 launch and real-user
validation rather than completing a speculative large-scale Feed rewrite
before App Store release.

Defined the post-launch target as a cursor-paginated, server-generated
Feed that returns small pages of ready-to-render entries.

Defined bounded server-side recommendation candidate generation as the
long-term direction for Taste Match recommendations at scale.

Identified view-time external-provider hydration as a pattern that
should not become a dependency of the large-scale Feed path;
render-ready artwork and metadata should be persisted wherever
practical.

Product Direction

Shifted the immediate product priority from continued Discovery &
Personalization expansion to V1 Launch Readiness.

Discovery and personalization remain core product pillars, but larger
Feed, recommendation, and infrastructure migrations are deliberately
deferred until after launch unless required for launch reliability.

Established scalability as a standing architecture requirement for
future development. New patterns that depend on unbounded global reads,
client-side processing of global datasets, global Realtime fan-out, or
repeated view-time external API hydration should be flagged before they
are extended.

Verified

Verified moderator Remove Content succeeds without an error.

Verified the processed report disappears from the Moderation queue.

Verified the removed list disappears from the creator's Profile / local
list state.

Verified removed content no longer remains available through stale
Create state after the creator-side Realtime removal handling.

Verified the moderation Supabase Edge Function passes Deno validation.

Deployed the updated moderation Supabase Edge Function successfully.

Verified npm run typecheck passes after the Realtime moderation-removal
changes.

Documentation

Updated CURRENT_STATE.md to version 2.4.

Updated ROADMAP.md to version 2.3.

Recorded V1 Launch Readiness as the current product milestone.

Recorded the current Feed scalability limitation and the deliberate
decision to defer cursor-paginated, server-generated Feed work until
post-launch.

Recorded collections_published_feed_idx as an existing database
foundation for the future Feed architecture.

v2.4 --- Password Recovery

Released: August 17, 2026

This release completes Top3's email password-recovery experience.
Returning users can request a password-reset email from Email Sign In,
open their email client directly from Top3, return through the recovery
deep link, choose a new password, and sign back in.

Added

Forgot Password

Added a Forgot password? action to the Email Sign In form.

Added app/(auth)/forgot-password.tsx.

Added email validation and Supabase password-reset email requests.

Added a Check your email success state after the reset request is sent.

Added an Open Email App action using the same message:// email-client
pattern as the onboarding confirmation flow.

Reset Password

Added app/(auth)/reset-password.tsx.

Added password-recovery deep-link session handling.

Added new-password and confirmation fields with password visibility
controls.

Added password-length and matching-password validation.

Added successful password update through Supabase Auth.

Improved

Password Recovery Errors

Added friendly handling when the submitted new password matches the
account's current password.

Expected same-password validation now shows Choose a different password
instead of triggering the Expo development error overlay.

Recovery Testing

Confirmed that Supabase permits reuse of a previously used password in a
later reset; only the account's current password is rejected as the new
password during that reset.

Verified

Verified reset-email delivery.

Verified Open Email App from the Forgot Password confirmation state.

Verified the password-reset deep link returns to Top3.

Verified the recovery session is established.

Verified a new password can be set successfully.

Verified sign-in succeeds with the changed password.

Verified a previously used password can be used again in a later
recovery flow.

Verified attempting to reset to the current password produces the
friendly Choose a different password alert with no Expo red error
overlay.

Verified npm run typecheck passes.

Checkpoint

Committed and pushed db8b367 --- Add forgot password flow.

Documentation

Updated CURRENT_STATE.md to version 2.3.

Updated ROADMAP.md to version 2.2.

Recorded password recovery as a completed authentication foundation
while preserving Discovery & Personalization as the active roadmap
milestone.

v2.3 --- Onboarding & Account Flow

Released: August 17, 2026

This release completes and polishes Top3's redesigned first-use
onboarding and account lifecycle. New users can create their first Top 3
list before creating an account, carry that list through authentication,
publish it after email confirmation, and continue through product
education for Lists, Overall rankings, and Taste Match.

Added

First-List Onboarding

Added a signed-out onboarding experience that lets new users choose a
category / topic and build their first Top 3 list before account
creation.

Preserved the onboarding list while the user moves through account
creation and authentication.

Email Confirmation Callback

Added app/(auth)/auth-callback.tsx to complete the email-confirmation
deep-link session handoff.

Added pending-list publishing after the authenticated session is
established.

Added a consistent verification presentation across the callback →
application-entry handoff.

Post-Publish Product Education

Added a Lists → Overall onboarding transformation after the first list
is published.

Added synchronized transition timing across the segmented toggle,
headline / supporting copy, and published / Overall cards.

Added Overall ranking education using the same card layout language as
the published list.

Preserved category-specific artwork proportions and applicable
media-preview controls in the Overall onboarding card.

Added Taste Match onboarding after the Overall ranking explanation.

Account Deletion

Added lib/supabase/account.ts.

Added the delete-account Supabase Edge Function.

Added permanent account deletion from Settings.

Added local welcome / onboarding reset after successful account deletion
so a deleted user returns to the beginning of onboarding.

Improved

Taste Match Onboarding

Refined the Taste Match score animation so it begins at 0 and is already
counting while the card fades into view.

Authentication & Browser Handoff

Improved the return from browser-based email confirmation so the user
sees a consistent verification treatment while Top3 establishes the
session and publishes the pending first list.

Returning-User Intent

Preserved the distinction between new-account creation and existing-user
sign in during onboarding so returning users do not accidentally
continue through new-user onboarding.

Terminology

Standardized "Lists" as the preferred user-facing term for Top 3s.

Preserved existing collection terminology where it remains part of
internal code, types, database helpers, persistence architecture,
filenames, or historical documentation.

Removed

Removed app/welcome.tsx.

Removed components/welcome-screen.tsx.

The onboarding experience now owns the new-user entry flow.

Verified

Verified the redesigned onboarding flow on device.

Verified the Published → Overall synchronized transition on device.

Verified the Taste Match onboarding animation on device.

Verified account deletion returns the app to the new-user onboarding
state.

Verified the browser → app email-confirmation handoff.

Verified npm run typecheck passes with the complete staged working
state.

Checkpoint

Committed and pushed 85d2794 --- Complete onboarding and account flow.

Documentation

Updated CURRENT_STATE.md to version 2.2.

Updated ROADMAP.md to version 2.1.

Standardized current product documentation around Lists as the preferred
user-facing term while preserving historical milestone terminology.

v2.2 --- Onboarding Authentication & Video Games Search Architecture

Released: August 13, 2026

This release refines the signed-out onboarding and returning-user
authentication flow, enables Video Games search during onboarding, and
standardizes the application-facing search-provider layer around Top3
content domains rather than external API names.

Added

Onboarding Authentication Intent

Added persistent onboarding authentication intent so Top3 can
distinguish between users creating a new account and existing users
signing in from the onboarding publish flow.

Added pending-publish state for onboarding collections.

Improved

Onboarding & Returning-User Flow

Preserved access to the onboarding flow for new signed-out users.

Returning signed-out users are routed to Sign In rather than Create
Account after the welcome experience has already been seen.

Existing users who choose Sign In while publishing an onboarding Top 3
are routed into their authenticated experience rather than continuing
through new-user onboarding.

Preserved the onboarding collection while authentication is in progress.

Video Games Search

Enabled Video Games search for signed-out users during onboarding.

Updated the Video Games Edge Function so the mobile client can invoke it
with the app's publishable key while Twitch OAuth and the IGDB client
secret remain server-side.

Preserved Video Games search for authenticated users.

Changed

Video Games Integration Naming

Renamed providers/games.ts to providers/video-games.ts.

Renamed lib/supabase/igdb.ts to lib/supabase/video-games.ts.

Renamed the Supabase Edge Function from igdb-search to
video-game-search.

Updated supabase/config.toml for video-game-search.

Updated the mobile client to invoke video-game-search.

Kept IGDB-specific terminology inside the provider integration where it
accurately describes the external service.

Provider Architecture Naming

Renamed providers/google-books.ts to providers/books.ts.

Renamed providers/tmdb.ts to providers/movies-and-tv.ts.

Confirmed providers/music.ts already uses the correct application-facing
domain name while Apple Music-specific communication remains in
lib/supabase/apple-music.ts and the apple-music-search Edge Function.

Standardized the application-facing provider layer around content
domains:

providers/books.ts

providers/movies-and-tv.ts

providers/music.ts

providers/video-games.ts

Kept Google Books, Open Library, TMDB, Apple Music, IGDB, and Twitch
terminology inside the integration code where those names accurately
describe the underlying external services.

This keeps the application architecture independent of the specific
metadata provider supplying each content domain.

Removed

Removed the old deployed igdb-search Supabase Edge Function after
verifying video-game-search.

Removed the unused providers/musicbrainz.ts implementation after
confirming it had no active runtime imports or references.

Verified

Verified signed-out Video Games search during onboarding on device.

Verified authenticated Video Games search continues to work.

Verified the renamed video-game-search Supabase Edge Function after
deployment.

Verified the old igdb-search deployment was removed.

Verified npm run typecheck passes after the client-side rename and
onboarding changes.

Verified the Video Games Edge Function passes Deno validation.

Verified npm run typecheck passes after the Books and Movies / TV
provider renames and removal of the unused MusicBrainz provider.

Documentation

Updated CURRENT_STATE.md to reflect the current Video Games integration
architecture and signed-out onboarding support.

Updated TECHNICAL_ROADMAP.md to use current Video Games naming and
architecture.

Updated ARCHITECTURE.md to document the domain-oriented provider
abstraction and remove obsolete RAWG and MusicBrainz references from the
current architecture.

Preserved the historical v1.9 IGDB entries below because they accurately
record the architecture and filenames that existed at that milestone.

v2.1 --- Movie & TV Trailer Playback

Released: August 12, 2026

This release adds in-app Movie and TV trailer playback throughout Top3,
extends the existing media-control pattern beyond Apple Music previews,
and adds availability-aware trailer controls so play buttons are hidden
when TMDb does not provide a usable trailer.

Added

Movie & TV Trailer Discovery

Added Movie trailer lookup through TMDb video metadata.

Added TV Show trailer lookup through TMDb video metadata.

Trailer selection prioritizes official YouTube trailers, then other
YouTube trailers, then YouTube teasers.

In-App Trailer Playback

Added react-native-webview.

Added YouTube embed playback inside Top3 rather than opening the
external YouTube app.

Added a black full-screen trailer presentation with a vertically
centered 16:9 player.

Added a subtle circular close control positioned above the trailer
player.

Delayed the close control until the trailer WebView finishes loading and
fades it in for a more polished transition.

Trailer Controls

Added Movie and TV trailer controls to:

Search results

RankedItemCard

Top3Card

Community / Overall Top3 ranking rows

Category Feed Overall ranking rows

Because Feed, Profile, Published Top 3, and Category Feed Lists reuse
Top3Card, trailer playback is available across those surfaces as well.

Trailer Availability

Added an in-memory trailer URL cache in providers/tmdb.ts.

Cached both successful trailer URLs and null results when TMDb returns
no usable trailer.

Added getCachedTrailerAvailability() to expose confirmed available,
confirmed unavailable, and not-yet-checked states.

Added availability pre-checks before Movie / TV play buttons are
rendered.

Movie / TV play buttons are now hidden when TMDb has no usable trailer.

Cached trailer URLs are reused when the user taps play.

Improved

Media Playback Coordination

Starting a Movie or TV trailer stops any active Apple Music preview.

Preserved the existing one-at-a-time shared Music preview behavior.

Preserved Song, Album, and Artist preview controls across Search,
RankedItemCard, Top3Card, Category Feed Overall, and Community / Overall
Top3.

Overall Ranking Presentation

Refined Category Feed Overall ranking rows to better align with the
existing Top3Card / RankedItemCard visual language.

Kept the approved compact row treatment, shared artwork sizing, ranking
hierarchy, and right-side media controls.

Known Limitation

Some YouTube trailers may still be unavailable in a specific country or
region even when TMDb identifies a usable trailer.

The current availability check confirms that TMDb returns a usable
YouTube trailer but does not guarantee country-specific playback.

Regional validation is deferred because Top3 does not currently maintain
a reliable user country / location value.

Future work could validate YouTube embeddability and regional
restrictions if Top3 later introduces an appropriate country / region
source.

Verified

Verified Movie trailer playback on device.

Verified TV Show trailer playback on device.

Verified in-app YouTube playback rather than external YouTube-app
playback.

Verified the refined delayed circular close control.

Verified trailer availability behavior in Search.

Verified trailer availability behavior in RankedItemCard.

Verified trailer availability behavior across Top3Card surfaces,
including Feed, Profile, Published Top 3, and Category Feed Lists.

Verified trailer availability behavior in Community Top3.

Verified trailer availability behavior in Category Feed Overall.

Verified music previews remain functional across the supported surfaces.

Verified Category Feed Overall presentation after the media-control
layout refinement.

Verified npm run typecheck passes after the completed rollout.

Documentation

Updated CURRENT_STATE.md with the completed Movie / TV trailer
architecture, availability cache, supported surfaces, and regional
playback limitation.

Updated ROADMAP.md to record Movie / TV trailers as a completed
discovery foundation and defer regional YouTube validation as a future
provider-resiliency enhancement.

v2.0 --- Apple Music Expansion & Music Discovery Refinement

Released: August 11, 2026

This release expands Top3's Music experience beyond Songs to support
Albums and Artists, improves Apple Music suggestions toward more
evergreen and canonical results, and extends preview playback so Albums
and Artists can surface representative music directly in search results.

Added

Music Topics

Added Albums as a supported Music topic.

Added Artists as a supported Music topic.

Added Apple Music Album search and Artist search through the existing
authenticated apple-music-search Supabase Edge Function.

Album Previews

Added representative track preview URLs to Album search results.

Album preview enrichment selects a representative track from the album
so users can preview music directly from an Album result.

Artist Previews

Added representative song preview URLs to Artist search results.

Artist preview enrichment allows users to preview music directly from an
Artist result.

Artist Canonical Enrichment

Added Apple Music top-results enrichment for Artist searches.

Canonical Apple Music artist data can provide artist artwork and genre
metadata when the standard search result is incomplete or points to a
weaker duplicate.

Improved

Music Suggestions

Refined Album suggestions to favour evergreen, long-term popular albums
rather than relying primarily on what is currently popular.

Refined Artist suggestions to favour evergreen, canonical artists rather
than relying primarily on current popularity.

Refined Song suggestions using the same evergreen-oriented approach.

Preserved the existing five-at-a-time suggestion and Shuffle experience.

Album Search

Enriched Album search results with representative track previews where
Apple Music provides preview audio.

Preserved Album artwork and artist metadata while adding preview
playback support.

Artist Search

Improved Artist search ranking and deduplication so canonical exact-name
matches rank ahead of weaker or duplicate results.

Improved exact artist searches such as Nirvana so the canonical Apple
Music artist result is selected and enriched with the correct artwork
and genre metadata.

Preserved representative preview playback for enriched canonical Artist
results.

Music Search Presentation

Updated music-related search loading artwork placeholders to use square
proportions instead of the portrait proportions used by Movies, Books,
TV Shows, and Video Games.

Kept music artwork presentation aligned with the shared square Music
artwork treatment.

Changed

Apple Music Search Enrichment

Extended apple-music-search so Album and Artist results can be enriched
after the initial Apple Music search response.

Artist canonical-result enrichment now uses Apple Music top-results data
to resolve stronger canonical matches.

Artist ranking and deduplication now prefer the canonical enriched
result when duplicate or competing exact-name results are returned.

Verified

Verified Album preview playback on device.

Verified Artist preview playback on device.

Verified canonical Nirvana Artist search result displays the correct
artist artwork and Alternative genre metadata.

Verified Artist ranking and deduplication on device.

Verified square music search loading placeholders on device.

Verified the updated apple-music-search Edge Function with Deno
validation.

Deployed the updated apple-music-search Supabase Edge Function after
each validated server-side change.

Verified npm run typecheck passes after the client-side music search
presentation changes.

Documentation

Updated CURRENT_STATE.md to reflect Albums and Artists as active Music
topics.

Recorded evergreen Music suggestion improvements.

Recorded Album and Artist preview enrichment.

Recorded Artist canonical-result enrichment, ranking, and deduplication
improvements.

v1.9 --- Discovery, Search & Recommendation Refinement

Released: August 10, 2026

This release strengthens Top3's discovery experience across Books, Video
Games, the Home Feed, and Taste Match. It completes the migration from
RAWG to IGDB, establishes a shared search-provider architecture,
improves search and suggestion quality, and refines how personalized
Taste Match recommendations are presented and explored.

Added

Video Game Search

Added IGDB as the active Video Games data provider.

Added the authenticated Supabase Edge Function igdb-search.

Added server-side Twitch OAuth authentication for IGDB.

Added in-memory Twitch access-token caching in the Edge Function.

Added IGDB cover art, release year, and normalized five-star ratings.

Added prefix fallback searching for partial game titles.

Added search aliases where required to improve common-title matching.

Shared Search Architecture

Added providers/search.ts as the shared category-to-provider registry.

Added providers/games.ts.

Added lib/supabase/igdb.ts.

Added reusable hooks/use-debounced-value.ts.

Standardized search debounce at 300 ms across Movies, TV Shows, Books,
and Video Games.

Discovery & Suggestions

Added curated book suggestions.

Added reusable SearchInput.

Added reusable Card.

Added reusable SecondaryActionPill.

Added reusable SectionHeader.

Feed

Added native pull-to-refresh to the Home feed.

Improved

Video Game Search

Improved game-title relevance scoring so exact and stronger title
matches rank ahead of loosely related results.

Improved partial-title searches through prefix fallback.

Filtered secondary IGDB content such as DLC, expansions, bundles, and
mods where possible.

Improved generic Video Games suggestions.

Book Search

Improved Google Books result relevance.

Improved edition deduplication so alternate editions can be consolidated
without incorrectly removing distinct books that share title words.

Improved handling of searches where query terms appear within longer,
distinct book titles.

Improved default Books discovery through curated popular suggestions.

Personalized Feed & Recommendations

Refined personalized Feed recommendation presentation.

Added Taste Match recommendation explanations based on shared ranked
picks.

Made the full recommendation explanation block tappable.

Connected recommendation explanations directly to the recommended user's
Taste Match screen.

Preserved recommendation styling as a compact two-line treatment.

Taste Match

Added an animated count-up for the Taste Match percentage on screen
load.

Refined animation pacing so the count slows naturally as it approaches
the final score.

Updated the Taste Match summary area to use a white background.

Applied the shared purple accent to Taste Match summary and
recommendation messaging.

Matched the summary-card keyline treatment to the ranked-picks card.

Tightened spacing within the ranked-picks presentation.

Refined recommendation-message line spacing.

Feed Refresh

Pull-to-refresh reloads published posts and author data.

Refreshing preserves the existing feed instead of returning to the full
initial Loading feed... state.

Product & UI

Added and refined Settings, About, and Privacy screens.

Continued consolidation of shared colours, spacing, and reusable
presentation patterns.

Refined follow-request and notification presentation.

Changed

Video Game Provider

Replaced RAWG with IGDB after repeated RAWG Cloudflare HTTP 522 origin
failures.

Removed providers/rawg.ts from the active application.

Removed RAWG-specific genre IDs from constants/top3-categories.ts.

Removed the RAWG API key from the application environment.

Search Routing

Moved application search routing to the shared provider registry.

Moved post hydration to the shared searchByCategory() path.

Preserved provider-specific ranking, fallback, filtering, and API
behaviour within each provider.

Verified

Verified improved Books search and suggestion behaviour on device.

Verified improved Video Games search and suggestion behaviour on device.

Verified Taste Match percentage animation and visual refinements on
device.

Verified recommendation explanation navigation to Taste Match.

Verified Home feed pull-to-refresh.

Verified TypeScript with npm run typecheck.

Deployed the updated igdb-search Supabase Edge Function.

Committed and pushed checkpoint f833160 --- Polish discovery,
recommendations, and social experience.

Documentation

Updated CURRENT_STATE.md to version 2.0.

Recorded the completed discovery, search, recommendation, Taste Match,
and Feed-refresh work.

Preserved startup authentication monitoring as active technical debt.

v1.8 --- Private Accounts, Settings & Authentication Stability

Released: August 6, 2026

This release completes Top3's first implementation of private accounts
while refining the profile, settings, authentication, and notification
experiences. It also focuses on stability improvements around
authentication lifecycle events and overall application polish.

Added

Private Accounts

Added dedicated Privacy screen.

Moved account visibility controls from Edit Profile into Settings.

Added follow request notifications with Accept and Decline actions.

Added support for resending follow requests after they are declined.

Added follow request state handling across public profiles.

Settings

Added dedicated Settings entry points for Edit Profile and Privacy.

Added standalone Sign Out action.

Improved

Authentication

Improved AuthProvider initialization to eliminate session restoration
race conditions.

Prevented authenticated screens from querying Supabase before
authentication state is fully established.

Improved sign-out experience by preventing post-logout data requests.

Updated email sign-in to provide friendly authentication errors instead
of development error overlays for expected invalid credentials.

User Experience

Removed Edit Profile action from the Profile screen in favour of the
centralized Settings experience.

Refined Settings layout and sign-out treatment.

Refined Privacy screen layout and spacing.

Simplified follow request presentation.

Improved notification action styling for follow requests.

Stability

Added additional guards around authenticated Supabase queries.

Improved profile loading during authentication transitions.

Verified

Verified authentication initialization after cold launch.

Verified sign-out navigation.

Verified Settings and Privacy navigation.

Verified follow request lifecycle.

Verified TypeScript with npm run typecheck.

Documentation

Updated CURRENT_STATE.md.

Updated ROADMAP.md progress.

Recorded authentication and private account refinements.

v1.7 --- Supabase Realtime

Released: August 4, 2026

This release completes Top3's first phase of live multi-user
synchronization by introducing a shared Supabase Realtime architecture.
Notifications, likes, comments, and follows now synchronize
automatically across connected users without requiring manual refreshes.

Added

Realtime Architecture

Added shared lib/supabase/realtime.ts subscription helper.

Added reusable realtime subscription pattern across context providers.

Added realtime subscriptions for Notifications.

Added realtime subscriptions for Likes.

Added realtime subscriptions for Comments.

Added realtime subscriptions for Following.

Improved

Social Experience

Live synchronization of likes.

Live synchronization of comments.

Live synchronization of follows.

Automatic notification updates.

Unified realtime architecture across the application.

Verified

Verified notification INSERT and UPDATE synchronization.

Verified like INSERT and DELETE synchronization.

Verified comment INSERT and DELETE synchronization.

Verified follow INSERT and DELETE synchronization.

Verified optimistic updates continue to work correctly with realtime.

Verified TypeScript with npm run typecheck.

Documentation

Updated CURRENT_STATE.md to version 1.7.

Updated ROADMAP.md to reflect completed realtime milestone.

Recorded commit a3c2225 as the last verified milestone.

v1.6 --- In-App Notifications

Released: August 2, 2026

This release introduces Top3's in-app notification system, completing
the core social engagement loop. Notifications are now generated
automatically for likes, comments, and follows through Supabase database
triggers and surfaced through a dedicated Notifications experience.

Added

Notifications

Added Supabase-backed notifications.

Added NotificationProvider.

Added Notifications tab.

Added bottom-tab unread badge.

Added relative timestamps.

Added actor profile enrichment.

Added collection title enrichment.

Added read / unread state.

Added "Mark all as read".

Added pull-to-refresh support.

Added navigation to published collections from like and comment
notifications.

Added navigation to public profiles from follow notifications.

Database Automation

Added automatic notification trigger for likes.

Added automatic notification trigger for comments.

Added automatic notification trigger for follows.

Improved

Social Experience

Completed the in-app notification experience for likes, comments, and
follows.

Unified notification loading through a shared context provider.

Improved notification readability with actor names, avatars, and
contextual collection titles.

Verified

Verified end-to-end like notifications.

Verified end-to-end comment notifications.

Verified end-to-end follow notifications.

Verified unread badge updates.

Verified notification navigation.

Verified TypeScript with npm run typecheck.

Documentation

Updated CURRENT_STATE.md to version 1.6.

Recorded commit b2dad2c as the last verified milestone.

v1.5 --- Persistent Profile Avatars & Authentication Experience

Released: August 2, 2026

This release adds persistent profile avatars through Supabase Storage
and completes a broader refinement of the authentication and profile
experience.

Added

Profile Avatars

Added an avatar_url column to the Supabase profiles table.

Added a public Supabase Storage bucket named avatars.

Added user-specific avatar storage paths based on the authenticated user
ID.

Added persistent avatar uploads through lib/supabase/storage.ts.

Added public avatar URL generation.

Added support for replacing an existing avatar.

Added avatar loading across sessions and devices.

Added a local avatar preview before saving.

Added a saving state while profile updates are in progress.

Added a "Tap photo to change" affordance.

Added client-side avatar file-size validation.

Added a 5 MB bucket-level file-size restriction.

Added image MIME-type restrictions.

Storage Security

Added authenticated upload policies scoped to each user's own avatar
folder.

Added authenticated update policies scoped to each user's own avatar
folder.

Added authenticated delete policies scoped to each user's own avatar
folder.

Added authenticated select access scoped to each user's own avatar
folder to support Storage upsert.

Removed broad public object-listing access while preserving public
avatar URLs.

Authentication Experience

Added a dedicated provider-choice Sign In screen.

Added Apple, Google, and Email options to both account creation and sign
in.

Added a reusable GoogleAuthButton.

Added a reusable EmailAuthButton.

Added Google's approved colour G SVG asset.

Added the official native Apple authentication button.

Added dedicated Email Sign In and Email Sign Up form screens.

Routed users who sign out to the provider-choice Sign In screen.

Design System

Expanded PageHeader to support left- and centre-aligned layouts.

Applied PageHeader to authentication screens.

Applied PageHeader to Edit Profile.

Clarified the role of ScreenHeader as the top navigation bar.

Clarified the role of PageHeader as the page title and optional subtitle
below the navigation bar.

Standardized page-title placement across authentication, collection, and
profile screens.

Tooling

Added react-native-svg.

Added react-native-svg-transformer.

Added metro.config.js for SVG imports.

Added svg.d.ts for SVG TypeScript declarations.

Added Expo FileSystem support for avatar uploads.

Improved

Profile Persistence

Updated ProfileProvider to load and persist avatar_url.

Updated profile mapping between Supabase rows and the application
UserProfile type.

Updated profile saving to wait for avatar upload and database
persistence before navigating away.

Added optimistic profile updates with rollback on failure.

Added cache-busting when replacing an avatar.

Disabled profile editing while a save is in progress.

Added friendly failure feedback when a profile update cannot be
completed.

Authentication Navigation

Standardized provider-selection flow for account creation and
returning-user sign in.

Removed unnecessary back buttons from top-level provider-choice screens.

Preserved back navigation on Email Sign In and Email Sign Up screens.

Updated sign-out navigation so users return to the full Sign In
provider-choice screen instead of the email-only form.

User Interface

Standardized authentication-screen backgrounds and shared colour tokens.

Standardized title and subtitle layouts with PageHeader.

Improved the visual consistency of Apple, Google, and Email
authentication buttons.

Improved Edit Profile avatar discoverability and pressed-state feedback.

Fixed

Fixed avatar persistence after app restart.

Fixed avatar persistence after sign out and sign in.

Fixed replacement of an existing avatar by adding the scoped
authenticated select policy required by Storage upsert.

Fixed profile navigation occurring before avatar upload completed.

Fixed inconsistent title placement across authentication and profile
screens.

Fixed signed-out users being routed directly to the Email Sign In form.

Verified

Verified avatar upload to Supabase Storage.

Verified avatar URL persistence in the profiles table.

Verified avatar replacement.

Verified avatar persistence after force-closing and reopening the app.

Verified avatar persistence after signing out and signing back in.

Verified TypeScript with npm run typecheck.

Documentation

Updated CURRENT_STATE.md to version 1.5.

Recorded commit 32b5478 as the last verified milestone.

Recorded persistent profile avatars as complete.

Updated authentication, navigation, design-system, and technical-debt
documentation.

v1.4 --- Native Authentication Complete

Released: July 31, 2026

This release completes Top3's native authentication experience. Users
can now authenticate using Email, Sign in with Apple, or Sign in with
Google while sharing a common Supabase authentication architecture and
persistent session model.

Added

Google Authentication

Added native Google Sign-In using
@react-native-google-signin/google-signin.

Added Google identity-token exchange through Supabase Auth.

Added support for both new-user registration and returning-user sign-in.

Added persistent Google-authenticated Supabase sessions.

Added native Google account selection on iOS.

Platform Configuration

Created separate Google Cloud iOS and Web OAuth clients.

Configured the Google provider in Supabase.

Added both accepted Google OAuth client IDs to Supabase.

Added the Google Sign-In Expo config plugin.

Added the reversed iOS URL scheme to app.json.

Added Google client IDs to the application's public environment
configuration.

Created and installed a new EAS iOS development build.

Improved

Authentication Flow

Expanded the shared authentication service to support Email, Apple, and
Google.

Preserved the existing AuthProvider and session restoration
architecture.

Routed successful Google authentication through the existing application
entry point.

Preserved existing email and Apple authentication behaviour.

User Experience

Added silent handling of cancelled Google sign-in attempts.

Replaced technical Google authentication alerts with friendly
user-facing messages.

Aligned Google authentication behaviour with the existing Apple
experience.

Documentation

Updated CURRENT_STATE.md to version 1.4.

Recorded native Google authentication as complete.

v1.3 --- Native Apple Authentication

Released: July 31, 2026

This release adds native Sign in with Apple and completes the first
production-ready social authentication provider for Top3.

Added

Authentication

Added native Sign in with Apple using expo-apple-authentication.

Added Apple identity-token exchange through Supabase Auth.

Added support for both new-user registration and returning-user sign-in.

Added persistent Apple-authenticated Supabase sessions.

Added Apple name metadata preservation when available during first
authorization.

Platform Configuration

Enabled the Sign in with Apple capability for the iOS bundle identifier.

Added ios.usesAppleSignIn to Expo configuration.

Added the expo-apple-authentication config plugin.

Created and installed a new EAS iOS development build.

Enabled the Apple provider in Supabase.

Added com.jeremylinskillsteam.top3 as the Apple Client ID.

Feed

Added an authentication guard before loading published collections.

Improved

Authentication Flow

Integrated Apple authentication into the existing authentication
service.

Reused the existing AuthProvider and session flow.

Routed successful Apple authentication through the existing application
entry point.

Preserved email authentication and verification behaviour.

Session Handling

Improved first-login session initialization.

Improved session restoration.

Prevented authenticated screens from querying Supabase before auth
initialization completed.

Fixed

Fixed the Feed permission error after first Apple sign-in.

Fixed the authentication timing race during session initialization.

Improved handling of cancelled Apple authorization attempts.

Documentation

Updated CURRENT_STATE.md to version 1.3.

v1.2 --- Design System & Collection Flow Refinement

Released: July 31, 2026

This release focused on improving consistency, maintainability, and the
overall collection creation experience while establishing reusable UI
components.

Added

Reusable PageHeader component.

Reusable Chip component.

Shared page layout architecture.

Curated search suggestions that transition to community-driven
suggestions.

Improved

Standardized Create, Search, and Collection layouts.

Unified spacing, typography, and chip styling.

Expanded the reusable component library.

Continued migration away from duplicated UI.

Fixed

Eliminated inconsistent page-title layouts.

Eliminated duplicated chip implementations.

v1.1 --- Social Foundation Complete

Released: July 30, 2026

This release completed the migration of comments and likes to Supabase,
establishing the application's backend social foundation.

Added

Supabase-backed comments.

Supabase-backed likes.

Optimistic updates.

Verified Row Level Security policies.

Database indexes and constraints.

Stability validation and documentation updates.

Improved

Comment responsiveness.

Like responsiveness.

Feed synchronization.

Overall stability.

Fixed

Comment-count synchronization.

Persistence after restart.

Collection ID mapping.

v1.0 --- Platform Foundation

Released: July 2026

This milestone established the core architecture of Top3 as a persistent
social application.

Added

Supabase authentication.

Persistent sessions.

User profiles.

Collection publishing.

Personalized Feed.

Discover.

Community Top3.

Overall Top3.

Taste Match.

Prototype likes, comments, and following.

TMDB, Google Books, RAWG, and MusicBrainz integrations.

EAS Development Build.

Context-based architecture.

Improved

Feed personalization.

Recommendation quality.

Publishing workflow.

Metadata enrichment.

Fixed

Publishing reliability.

Draft persistence.

Feed and profile restoration.

Collection editing reliability.
