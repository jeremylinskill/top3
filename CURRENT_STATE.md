<!-- top3-release-2026-12-16-phase2 -->
## Current Production checkpoint

Production runtime `1.2.0`, verified release tag `production-2026-12-16-phase2` at `b0b15a71bf6a92e7fd018aeee9873d272890c738`, EAS update group `24f2a87b-c59b-4020-bab2-708075171989`. Movie franchise requests, fulfillment and notification campaign support are live. Both installed mobile apps and the Phase 2 Production functionality checks passed. Older-client compatibility, full-audience delivery and dependency remediation remain outstanding.

See [Phase 2 release record](docs/PRODUCTION_RELEASE_2026-12-16_PHASE2.md). Earlier release checkpoints below are historical.
<!-- /top3-release-2026-12-16-phase2 -->

<!-- top3-release-2026-12-16 -->
## Current Production checkpoint — December 16, 2026

Production runtime `1.2.0`, Git tag `production-2026-12-16` at `0ea4e893367439dcbe7a6500bb231649139d2eee`, EAS update group `90e30dd1-4ba6-4fed-80b3-3741119e9b54`. Both mobile updates published and verified; owner confirmed live franchise functionality. James Bond (25), MCU (38), and Star Wars (13) are active. Four database migrations and the separate 76-movie import completed. Franchise request sending remains disabled. Legacy-client compatibility, dynamic preview artwork and dependency remediation remain outstanding.

See [release record](docs/PRODUCTION_RELEASE_2026-12-16.md). Older checkpoint details below are historical where superseded.
<!-- /top3-release-2026-12-16 -->

<!-- top3-release-2026-12-13 -->
## Current Production release — December 13, 2026

- App runtime 1.2.0; Production Git commit `bfd033774ddd307ba15a14fe8d84017bc57f86cf`; annotated tag `production-2026-12-13`.
- EAS Production channel/branch; update group `4fe0504d-7107-48d2-94ab-e5dace542f5f`; iOS `01a27146-58dd-7f5c-94d5-b94e219c3940`; Android `01a27146-58dd-73db-9842-ba87d7d55414`.
- Website commit `a746814`; website tag `production-2026-12-13`; Cloudflare Worker version `3da74680-778d-4cdd-a71a-722d92a0ef99`.
- Supabase migration `20261213210000_add_public_shared_collection.sql` applied manually to Production and migration history repaired successfully with CLI 2.120.0.
- GitHub Production PR #2 squash merged; required checks, source/environment/baseline validation and both mobile bundle exports passed. EAS publication and post-release baseline checks passed on both platforms.
- Owner confirmed iPhone 15 end-to-end sharing, personalized/third-party previews, webpage and app opening, internal sharing and absence of the unreleased Games feature. Android update published; physical-device testing deferred.
- Production SQL and HTTP checks passed for public, removed and unpublished lists. No private-profile Production sample was returned. Development private-profile checks previously passed.
- Website privacy, support, terms, child safety and homepage returned HTTP 200. Updated privacy policy published December 13. No new native builds or store submissions.

This is the deployed source baseline, not a claim of full cross-platform certification. See [External sharing](docs/EXTERNAL_SHARING.md) and [Production release procedure](docs/PRODUCTION_RELEASE_PROCEDURE.md).

## Outstanding work / Development handoff — December 13, 2026

- Android physical-device external sharing and corrective-release regression testing; no-app download fallback on a real device; Production private-profile rejection test. No private sample was found in the release check. Banned/deleted account restrictions are implemented and were tested in Development; recheck in Production with suitable controlled fixtures if needed.
- Privacy-consent adequacy for automatic anonymous sharing of existing public lists and provider artwork / emoji licensing remain unconfirmed. The updated policy and settings are live; no existing-user announcement was sent and no new registration consent UI was added. No formal legal clearance is claimed.
- Review dependency audit findings (previous npm audit reported 54 vulnerabilities, including high/critical findings); do not blindly force dependency upgrades. Public repository history/archive and credential exposure review also pending.
- Integrate approved Production changes back into Development deliberately; reconcile `lib/share.ts` Development testing gate with Production gate, privacy dates and migration history. Do not blindly cherry-pick the Production-only flag over the Development test configuration. Bring in release safeguards separately and review conflicts.
- Development was on `feature/group-direct-messaging` at `203a970`, three local commits ahead of its remote, with eight modified source files and two untracked files. The pending category-filter work, search/provider/profile changes, Apple Music Edge Function work and dystopian movie-theme SQL must remain untouched until independently reviewed.
- Make the Cut and Ranking Challenge remain Development-only. Existing Video Games content-category support is distinct from these unfinished Games features. No Games feature rollout was approved in this release.
- Website release is on `feature/public-list-sharing`, tagged `production-2026-12-13`; `main` integration is pending. Review differences and preserve the deployed checkpoint.
- No additional deployment is needed for documentation. Do not infer that these documentation updates synchronize application code or resolve outstanding validation.
<!-- /top3-release-2026-12-13 -->

CURRENT_STATE.md

Project: Top3
Document Version: 3.4
Document versions are not published app versions.
Status: Post-launch Active Development
Last Updated: November 8, 2026
Current Working Branch: `fix/android-closed-test-dev-ota`
Last Verified Source Commit: `ddd6733` (November 8, 2026; before this documentation-only update)

Dashboard

Project Status

🟢 iOS app live at an earlier store version; v1.2.0 review submitted.
🟢 Android v1.2.0 available for closed testing; no public Android release.
🟢 One-to-one Direct Messaging validated in Development.
🟡 Production Direct Messaging remains staged/restricted.
🟡 Android public-launch data consolidation and release configuration remain outstanding.

Current Development Priority

Group Direct Messaging — **planning / architecture review only; not implemented**.
Preserve the existing one-to-one messaging feature while planning an additive
membership/invitation system. No Group DM migrations or features have been
applied to either database.

## November 8, 2026 — Current v1.2.0 Release and Development Checkpoint

**Store release state (last confirmed in the project conversation):**

- **iOS:** v1.2.0, build 19, submitted to Apple for review on November 7.
  Uses Production Supabase and the iOS Production environment. Manual release
  was selected, so approval is not equivalent to a public release. Current
  App Review outcome has not been independently rechecked.
- **Android:** v1.2.0, versionCode 8, submitted to Google Play Closed testing
  – Alpha on November 7. The initial `android-production` binary was built
  with Production Supabase and the `production` EAS Update channel. There is
  **no public Android release**. Latest Google review/track status has not
  been independently rechecked; device-side closed-testing functionality
  has been confirmed.
- Android v1.1.3/versionCode 7 previously used the EAS `closed-test` build
  profile and Development backend. Version 8 briefly pointed at Production
  before being redirected by an Android-only over-the-air update.

**Actual runtime environments as last device-verified:**

| Runtime | Supabase project | Notes |
| --- | --- | --- |
| Android closed test 1.2.0 (8) | Development `kkltzygebomopysklaqq` | Android-only EAS Update overrides the original Production-backed JS bundle; build channel remains `production` and runtime is `1.2.0`. |
| iOS App Store 1.2.0 (19) submission | Production `nxtowcheatxouypzqkzc` | Not modified by Android-only EAS Updates. |
| Local development / Supabase CLI | Development `kkltzygebomopysklaqq` | Confirm project ref before any backend operation. |

**One-to-one Direct Messaging (v1.2.0):**

- Implemented: mutual-follow eligibility, private 1:1 conversations, inbox,
  message sending, unread/read tracking, realtime updates, list sharing,
  reporting/blocking integration and privacy-preserving push navigation.
- Messages are limited to 2,000 characters; sender rate limiting and
  recipient/participant checks are enforced server-side. No message text
  is included in push previews; approved copy is “New message from
  [sender display name]” / “Tap to reply.”
- Seven Development SQL migrations beginning
  `20261107030000_direct_messages_foundation.sql` through
  `20261107060000_dm_production_staging_gate.sql` comprise the v1.2.0 DM
  foundation, tracking, moderation, realtime, push, sharing and staging.
- The corresponding Production deployment used a separately prepared
  guarded migration workspace. Production DM read/RPC privileges were
  intentionally restricted pending an explicit release decision. A read-only
  Production audit returned `false` for authenticated SELECT on
  `dm_conversations`, `dm_messages`, and `dm_read_states`.
- **Release blocker to resolve before iOS availability / public Android:**
  Production DM currently cannot function for normal signed-in users while
  those privileges remain revoked. Do not blindly enable the feature or
  remove restrictions; coordinate a secure activation and targeted review.

**Android-only EAS Updates verified November 8:**

| Git commit | EAS Update ID / Group ID | Purpose / result |
| --- | --- | --- |
| `3194343` | `41d24d00-88c9-4dac-87ca-b7f4e1caf13b` | Redirect Android 1.2.0 back to Development; permit DM UI on Development-backed release builds. Android confirmed back on Development. |
| `1c57a2e` | `d3a0b690-efcf-40a3-8ce0-d512095faf5b` | Fix Android DM composer covered by keyboard via `KeyboardAvoidingView` padding; confirmed on Samsung. |
| `ddd6733` | `475ca57f-79b5-432e-a1f7-253be55c1312` | Enable admin-only `Preview on Home` for Development-backed Android release builds; button and temporary Home preview verified on Samsung. |

All three updates were published on EAS branch `production`, **platform
Android only**, runtime `1.2.0`, with `--environment development`.
No new Google Play binary was created. EAS branch/channel naming does **not**
imply that the Android OTA bundle currently targets Production Supabase.
Before any public Android release, replace the Development-targeted update,
verify the actual backend connection, and coordinate the Production DM gate.

**Other recent development:** Request a Top 3; curated movie themes and
admin list ideas; Home feed campaign banners and admin notification composer;
Apple Music relevance improvements. Avoid assuming that every Development
feature is active in the public iOS application or Production backend.

**Account/data separation and future Android launch:**

- Google Play testing membership and Supabase user identity are separate.
  Development and Production users, collections, follows, likes, comments,
  and notification data do not synchronize automatically.
- Three Google-only accounts created in Production on November 7 —
  `jeannieadkins.37313`, `murielstewart.58416`, and
  `ouidafajardo.47045` — had no matching Google identity in Development.
  A read-only audit found no collections, follows, likes, or comments for
  these three accounts. Their device of origin is **not confirmed**;
  neither account deletion nor copying was performed.
- Do not replicate Supabase Auth records by hand or assume a simple DB copy
  can reconcile user IDs and relationships. Preserve Production identities
  and plan a deliberate Development-to-Production migration before Android
  goes public, including conflict detection and validation.

**Next controlled work:** Review current messaging architecture; create a
separate Group DM feature branch only after documenting the checkpoint;
implement schema, membership rules, inbox, UI, push and moderation in
Development first. Do not modify the already submitted iOS binary, Production
DM privileges, or the public store state as part of this planning step.

**Document routing:** Store gates and actual approval status require fresh
checks in App Store Connect/Google Play and `docs/RELEASE_CHECKLIST.md`.
The `docs/RELEASE_1_1_2_STATUS.md` snapshot below is historical.
All sections dated November 1 or earlier are retained for history; this
November 8 checkpoint supersedes their current-status assertions.

November 1, 2026 — v1.1.2 Release and Backend Checkpoint

**Release stage: submitted for review; not publicly published.**

• iOS 1.1.2, build 17, Production EAS/Supabase and `production` OTA channel:
  App Store Connect submission **Waiting for Review**; manual release chosen.
• Android 1.1.2, versionCode 6, Development EAS/Supabase and `closed-test`
  OTA channel: Google Play **Closed testing – Alpha**, **In review**.
• New public Android build must connect to Production Supabase; Google
  Production access/closed-testing eligibility has not yet been verified.
• Development and Production showed 79 identical applied migration versions
  during the alignment audit. This is not a complete independent schema audit.
• Reviewed Apple Music search, badge-enabled social/broadcast functions and
  draft deletion functions were deployed to and verified in Production.
• Production full-audience broadcasts remain disabled; the previous
  restricted canary did not authorize public sends.
• New app experiences: updated onboarding; conditional See all for Discover
  More People and People with Similar Taste; community member search;
  paginated profiles and Follow; collapsible headers; search tab icon;
  unread app-icon badges; administrator Delete Draft.
• Local TypeScript checks passed. The Development Delete Draft workflow was
  checked successfully. This checkpoint does not claim full device QA of
  all new flows or successful public app-store release.
• Development and Production remain logically separate; Production wins all
  conflicts in any future migration of Android Development-test user data.

**Current release record:** docs/RELEASE_1_1_2_STATUS.md.
**Notification operations:** docs/NOTIFICATION_1_1_2_STATUS.md.
**Store release gates:** docs/RELEASE_CHECKLIST.md.

The material beginning with "October 21, 2026 Development Checkpoint"
and its related historical descriptions is preserved as an earlier snapshot;
where older production-status claims differ, the November 1 checkpoint wins.

October 21, 2026 Development Checkpoint

Significant committed work since the October 5 checkpoint includes:

• Server-driven Create flow and expanded artist Types and Themes.
• Musician catalogue, role standardization, verified artist connections,
  editorial controls, curated suggestions, and audit tooling.
• Notification campaign composition, draft management, scheduling,
  test delivery infrastructure, history, and delivery feedback.
• Comment reply schema support, comment editing, and social notification
  navigation improvements.
• Android application configuration, shared dependencies, notification
  artwork, and cross-platform authentication refinements.
• Floating navigation, scroll-responsive headers, system navigation-area
  handling, and extensive iOS / Android screen layout improvements.
• Search, Discover, artwork, onboarding, and shared-control refinements.
• Platform and operating-system analytics tracking.
• In-app privacy policy alignment and removal of the unnecessary
  Android microphone permission.
• Documented Type / Theme taxonomy rules and standardized card subtitles.

Album Soundtracks have been moved from Genres into Types. The related
Development migrations, Soundtracks search filter, 20 curated search
suggestions, and long-query input fix have been implemented and tested.

Soundtracks work is committed through 76d4836. Production promotion
and preservation / migration of existing Soundtrack lists are still
outstanding release tasks, not completed production changes.

The historical iOS V1 launch checklist is retained separately from the
new ongoing iOS / Android release checklist.

The production Top 3 website is live at top3taste.com. The site provides
the public launch/support surfaces and a branded HTTPS authentication
callback at https://top3taste.com/auth-callback/. Supabase email
confirmation verifies the signup first, then redirects to that branded
page. The app is opened only when the user taps the Open Top 3 button,
which forwards the verified Supabase session into the existing
top3:///auth-callback flow.

Custom Supabase SMTP is configured through Resend using the verified
email.top3taste.com sending domain. Branded email templates are in place
for account confirmation, password reset, and password-changed security
notification. Password recovery continues to use the existing direct
recovery deep-link flow.

Email signup now performs a conservative common-domain typo check before
account creation. High-confidence mistakes such as gmail.con can trigger
a Top 3 ActionSheet that offers the suggested domain while still
allowing the user to keep the address they entered.

On Search, tapping an audio-preview play/pause control dismisses the iOS
keyboard before toggling playback. Movie, TV, and Video Game trailer
playback also dismisses the keyboard before opening the trailer
experience.

Development & Production Environments

Status: ✅ Complete

Top3 now uses separate backend and analytics environments for routine
development and Production.

Supabase projects:

• Development --- Top3 - Dev
  Project ref: kkltzygebomopysklaqq
  URL: https://kkltzygebomopysklaqq.supabase.co

• Production --- existing production Top3 project
  Project ref: nxtowcheatxouypzqkzc
  URL: https://nxtowcheatxouypzqkzc.supabase.co

Local development and the EAS development environment use the
Development Supabase project. Production EAS configuration remains
pointed at Production.

The Supabase CLI is normally linked to Development. Before database
pushes, Edge Function deployments, secret changes, or other backend
mutations, confirm the intended project explicitly.

The Development database uses the same tracked migration history as
Production and currently has the eight active application Edge Functions:

• apple-music-search
• video-game-search
• apple-auth-token
• delete-account
• moderation
• repair-collection-artwork
• youtube-video-status
• send-push-notification

Development Auth is configured for Email, Apple, and Google. Apple uses
Development-specific signing credentials. Google uses the existing Web
and iOS OAuth client IDs with the current native-iOS nonce compatibility
setting. App authentication callbacks allow top3://**.

The Development avatars Storage bucket mirrors the Production contract:
public, 5 MB maximum file size, image/jpeg, image/png, and image/webp,
with the migrated user-scoped Storage policies.

Amplitude is also separated by environment. Local development and EAS
development send events to Top3 - Dev. Production continues to use the
Production analytics project.

Development sets AMPLITUDE_DELETE_FROM_ORG=False so account-deletion
testing remains scoped to Development analytics.

Development push delivery uses an environment-neutral Postgres trigger
that reads project_url and push_notification_webhook from Supabase Vault,
then calls send-push-notification asynchronously through pg_net.

Production retains its established push configuration. Before the new
Vault-backed push migration is ever promoted to Production, compatible
Production Vault values and Edge Function configuration must be in place.

Verified in Development:

• Email signup and confirmation
• Sign in with Apple
• Google Sign-In
• Apple refresh-token persistence
• avatar upload and persistence
• Apple Music search
• Expo push-token registration
• end-to-end push delivery to a physical iPhone
• Amplitude events arriving in Top3 - Dev

Private keys, service-role credentials, webhook secrets, refresh tokens,
and other privileged values must never be committed to Git or placed in
EXPO_PUBLIC_* variables.

Design System, Dark Mode & Startup Polish

Status: ✅ Complete for the current active UI audit

The reviewed active application UI uses shared semantic typography roles
from constants/typography.ts and semantic colour roles from
hooks/use-app-colors.ts. AppText is the shared semantic text layer across
the active dark-mode migration. Intentional exceptions such as emoji /
icon glyph sizing, provider artwork, and specialized typography without
a true shared-token match remain local.

The application follows the device appearance automatically. The primary
application background is #FAFAFA in light mode and #000000 in dark
mode, with semantic surface, border, and text colours supplied through
useAppColors(). The Top 3 purple accent remains distinct from primary
action styling and uses a brighter dark-mode variant where required.

Book, trailer, and audio preview sheets intentionally use the opposite
visual theme from the application: a light app opens dark preview sheets,
while a dark app opens light preview sheets. Shared preview-sheet colours
are supplied through hooks/use-preview-sheet-colors.ts. Trailer video
itself remains black.

The native splash → onboarding handoff keeps the branded onboarding
state present behind the splash. The onboarding icon is positioned within
the intro stage rather than as a persistent full-screen overlay, remains
stationary during the first intro presentation, and fades with the intro
content before the category-selection screen appears.

Onboarding categories are derived directly from TOP3_CATEGORIES and
alphabetized automatically. The two-column layout therefore adapts
without a manually maintained onboarding category order.

Current Priority (historical October 21 snapshot)

Maintain the October 21 development checkpoint and reconcile the
remaining documentation with the committed implementation.

Track outstanding production deployments, user-data compatibility,
native build requirements, and both store releases in
docs/RELEASE_CHECKLIST.md.

Keep routine development and testing on the dedicated Development
Supabase and Amplitude environments. Do not make Production database,
Edge Function, Auth, Storage, secret, or analytics changes unless they
are part of an intentional Production promotion.

Continue Type and Theme development only after reviewing the existing
taxonomy and relevant provider metadata. The next Album Type under
consideration is Compilation Albums; implementation is not yet committed.

Before each release, reconcile the actual Production environment with
Development and verify the release-specific checklist. A clean Git
working tree does not mean the production rollout is complete.

The current Feed architecture is acceptable for initial low-volume
launch and real-user validation, but it is not the intended large-scale
production architecture. Cursor-paginated, server-generated Feed work is
deliberately deferred until post-launch and should be treated as a
high-priority scalability initiative before published collection volume
becomes materially expensive for clients.

Architecture should always be discussed before implementation begins.
Scalability must be considered explicitly for new architecture and
data-access patterns because Top3 is intended to support a very large
user base.

Typecheck

✅ Passing

Known Blocking Bugs

None currently recorded in this document. Production release
readiness and full regression testing remain unverified; see
docs/RELEASE_CHECKLIST.md.

Project Summary

Top3 is a social discovery platform that helps people discover
entertainment and connect with others through curated Top 3 lists.

Lists are the foundation of the user experience.

Everything else---including discovery, recommendations, community
rankings, Taste Match, profiles, and social interaction---is derived
from published lists.

Implementation note: existing code, types, database helpers, and
persistence architecture may continue to use collection terminology
internally. "List" is the preferred user-facing product term.

Technology Stack

Framework

React Native

Expo SDK 54

Expo Router

TypeScript

Development

EAS Development Build

Metro configuration for SVG imports

React Native SVG

React Native SVG Transformer

Expo FileSystem

Expo Image Picker

Expo Audio

Expo Notifications

React Native WebView

Backend

Supabase Auth

Supabase Postgres

Supabase Storage

Supabase Edge Functions

Row Level Security

Analytics

Amplitude Analytics for React Native

State Management

React Context

Local Storage

AsyncStorage

AsyncStorage is used only for temporary or local application state that
does not yet require shared server persistence.

External Search Integrations

TMDB --- Movies and TV Shows

Google Books --- Books

Open Library --- Book fallback provider

IGDB --- Video Games

Apple Music --- Songs, Albums, and Artists

Apple Podcasts / iTunes Search + Lookup APIs --- Podcasts

Twitch OAuth --- Server-side IGDB authentication

Video game search is proxied through the Supabase Edge Function
video-game-search. The function accepts the app's publishable key so
Video Games search works during signed-out onboarding as well as for
authenticated users. The Twitch Client Secret is stored only in Supabase
Edge Function secrets and is never exposed to the mobile client.

Search for Songs, Albums, and Artists is proxied through the authenticated
Supabase Edge Function apple-music-search. Apple Music developer-token
credentials, including the private key, Key ID, and Team ID, are stored
only as Supabase Edge Function secrets and are never exposed to the
mobile client.

Podcast search and suggestions are implemented in providers/podcasts.ts
using Apple's public iTunes Search / Lookup endpoints and Apple Podcasts
chart feed. Podcast items persist Apple podcast identifiers, Apple
Podcasts URLs, artwork, and playable episode-preview information where
available.

Navigation

Bottom Tabs

Feed

Discover

Create

Notifications

Profile

Additional Screens

Authentication

Onboarding

Create Account provider selection

Sign In provider selection

Email Sign Up

Email Sign In

Forgot Password

Reset Password

Check Email

Auth Callback

Onboarding Published / Lists → Overall

Onboarding Taste Match

Lists and Discovery

List Creation

List Editing

Published List

Category Feed

Community Top3

Overall Top3

Search

Profiles and Social

Public Profile

Edit Profile

Taste Match

Followers

Following

Architecture

Application Providers

AuthProvider↓AuthGate↓OnboardingCollectionProvider↓ProfileProvider↓NotificationProvider↓FollowProvider↓LikeProvider↓CommentProvider↓Top3Provider↓AudioPreviewProvider

Search Architecture

providers/search.ts defines the shared SearchProvider contract and maps
application categories to provider implementations.

Movies → providers/movies-and-tv.ts

TV Shows → providers/movies-and-tv.ts

Books → providers/books.ts → Google Books with Open Library fallback

Video Games → providers/video-games.ts → lib/supabase/video-games.ts →
Supabase Edge Function video-game-search → IGDB

Songs, Albums, and Artists → providers/music.ts →
lib/supabase/apple-music.ts → authenticated Supabase Edge Function
apple-music-search → Apple Music

Podcasts → providers/podcasts.ts → Apple iTunes Search / Lookup APIs and
Apple Podcasts chart feed

Apple Music results include artwork and metadata. Songs include track
preview URLs; Albums and Artists are enriched with representative track
preview URLs where available. Podcast results include Apple podcast IDs,
artwork, show links, and on-demand episode preview lookup.

Provider-specific retry, fallback, filtering, ranking, and API behavior
remains inside each provider rather than being forced into the shared
registry.

The Search screen uses a 200 ms delayed provider-search trigger and
maintains an in-memory result cache.

Audio Preview Architecture

Audio preview playback is centralized through
context/audio-preview-context.tsx and AudioPreviewProvider.

The shared audio preview controller supports Apple Music items and Apple
Podcasts items, uses Expo Audio, and allows only one audio preview to play
at a time across the application. Podcast episode audio is resolved on
demand through providers/podcasts.ts.

Audio is configured with playsInSilentMode enabled so previews can play
through the iPhone speaker while the device is in silent mode.

Preview controls are currently integrated into:

Search results

RankedItemCard

Top3Card

Overall ranking rows in Category Feed

Community / Overall Top3 ranking rows

components/audio-preview-sheet.tsx is the shared Apple Music / Apple
Podcasts preview presentation. It detects the provider from the item,
uses the correct external destination and label, and participates in the
inverted preview-sheet theme.

Apple Music preview controls are shown when the Top3Item contains a
previewUrl. Podcast items can resolve a playable recent episode when the
preview is requested.

Existing song collections created before previewUrl support do not
automatically gain preview controls; newly selected and published Apple
Music items persist previewUrl with the collection item.

Movie & TV Trailer Architecture

Movie and TV trailer discovery is provided by
providers/movies-and-tv.ts.

TMDb video results are ranked to prefer official YouTube trailers, then
other YouTube trailers, then YouTube teasers.

The selected YouTube trailer URL is cached in memory by category and
TMDb item ID. A null cache entry records that TMDb returned no usable
trailer.

getCachedTrailerAvailability() exposes three states to the UI:

true --- a usable trailer is cached

false --- TMDb was checked and no usable trailer was found

undefined --- trailer availability has not yet been checked

Movie / TV surfaces pre-check trailer availability before rendering the
play button. Play buttons are hidden when TMDb has no usable trailer.

Trailer controls are integrated into:

Search results

RankedItemCard

Top3Card

Overall ranking rows in Category Feed

Community / Overall Top3 ranking rows

Trailer playback uses react-native-webview and YouTube embed URLs so
playback remains inside Top3 instead of opening the YouTube app.

The trailer player uses a black full-screen modal with a vertically
centered 16:9 player and a subtle circular close control positioned
above the player. The close control appears after the trailer WebView
finishes loading and fades in.

Starting trailer playback stops any active audio preview.

Known limitation: a trailer can still be blocked by YouTube for a
specific country or region even when TMDb returns a usable trailer. Top3
does not currently maintain user country / location information, so
regional YouTube validation is deferred.

Category Artwork Architecture

constants/category-artwork-rules.ts is the shared source of truth for
collection-item artwork dimensions.

Current rules:

Movies --- 64 × 96

Books --- 64 × 96

TV Shows --- 64 × 96

Video Games --- 64 × 96

Songs --- 64 × 64

Albums --- 64 × 64

Artists --- 64 × 64

Podcasts --- 64 × 64

Search, SearchResultSkeleton, RankedItemCard, Top3Card, Overall ranking
rows in Category Feed, and Community / Overall Top3 ranking rows use the
shared artwork rules so Songs, Albums, Artists, and Podcasts remain
square while Movies, Books, TV Shows, and Video Games retain portrait
artwork.

Presentation Layer

Layout

ScreenHeader

PageHeader

ScreenHeader owns the top navigation bar, including the Top 3 brand,
optional back navigation, and divider.

PageHeader owns the page title and optional subtitle below the
navigation bar. It supports both left- and centre-aligned layouts.

Controls

Chip

PrimaryButton

AuthProviderButton

GoogleAuthButton

EmailAuthButton

AppText

Content

RankedItemCard

Top3Card

CommentsSheet

SearchInput

Card

SecondaryActionPill

SectionHeader

TasteMatchBadge

Profile avatar controls

Forms

CollectionForm

EmailSignUpForm

EmailSignInForm

Authentication

Authentication is implemented through a shared service layer and
Supabase Auth.

The existing AuthProvider restores persisted sessions and responds to
authentication state changes for email, Apple, and Google accounts.

During startup, the authentication service restores the persisted
Supabase session and refreshes it before AuthGate releases the rest of
the application. This is intended to reduce intermittent startup
failures caused by stale or timing-sensitive JWTs.

Authentication & Onboarding Screen Flow

New signed-out user↓Onboarding intro↓Choose category / topic↓Build first
Top 3 list↓Publish↓Create Account├─ Continue with Apple├─ Continue with
Google└─ Continue with Email↓Email Sign Up↓Check Email↓Auth
Callback↓Pending list published↓Published / Lists → Overall
onboarding↓Taste Match onboarding↓Feed

Already have an account?↓Sign In├─ Continue with Apple├─ Continue with
Google└─ Continue with Email↓Email Sign In├─ Sign In└─ Forgot
Password↓Send Reset Link↓Check Email / Open Email App↓Recovery Deep
Link↓Reset Password↓Return to Sign In

The obsolete standalone Welcome route and WelcomeScreen component have
been removed. app/onboarding.tsx is the entry experience for new users.

The onboarding intro icon is rendered inside the intro stage and fades
out with the intro before category selection. Category choices are
derived from TOP3_CATEGORIES and sorted alphabetically, so newly added
categories such as Podcasts appear automatically without a separate
onboarding-order constant.

Provider-choice screens use the shared ScreenHeader and PageHeader
without a back button. Apple, Google, and Email choices use shared
authentication-button components for consistent light- and dark-mode
presentation.

Email form screens use the shared ScreenHeader with a back button so
users can return to provider selection.

Signing out routes users to the provider-choice Sign In screen rather
than directly to the email form.

Email confirmation deep links are handled by
app/(auth)/auth-callback.tsx. The callback establishes the Supabase
session and returns through app/index.tsx, which completes any pending
onboarding publish before routing forward.

The callback and pending-publish handoff use a consistent verification
presentation so the browser → app transition does not expose an
unrelated generic loading state.

Onboarding authentication intent distinguishes new-account creation from
returning-user sign in so an existing user does not accidentally
continue through new-user onboarding.

Password Recovery

Email password recovery is implemented through the shared authentication
service and Supabase Auth.

Email Sign In includes a Forgot password? action that opens
app/(auth)/forgot-password.tsx.

The Forgot Password screen validates the email address, requests a
Supabase password-reset email, and then presents a Check your email
state with an Open Email App action using the same message:// pattern as
the onboarding confirmation flow.

Password-reset deep links return to Top3 and establish the recovery
session before app/(auth)/reset-password.tsx allows the user to choose
and confirm a new password.

The reset form validates password length and matching confirmation
values. If Supabase reports that the submitted password is the same as
the current password, Top3 presents a friendly Choose a different
password alert without triggering the Expo development error overlay.

The recovery flow has been verified end-to-end on device, including
changing to a new password, signing in with the changed password,
reusing a previously used password in a later reset, and rejecting only
the password that is current at the time of the reset.

Email Authentication

Status: ✅ Complete

Supports:

Email sign up

Email sign in

Email verification flow

Email confirmation deep-link callback

Branded HTTPS email-confirmation bridge at top3taste.com/auth-callback/

Conservative common-domain typo suggestions during email signup

Custom Resend / Supabase account-confirmation email template

Forgot-password entry from Email Sign In

Password-reset email request through Supabase Auth

Open Email App action after requesting a reset

Password-recovery deep-link session handling

Dedicated Reset Password screen

Custom Resend / Supabase password-reset email template

Password-changed security notification email template

Friendly same-password validation without a development error overlay

Pending onboarding-list publishing after verification

Persistent Supabase sessions

Automatic session restoration

Startup session refresh before protected application queries

Dedicated email form screens

Friendly user-facing errors

Apple Sign In

Status: ✅ Complete

Supports:

Native iOS authentication

Apple Developer capability integration

Expo Apple Authentication

Supabase identity-token exchange

Persistent Supabase sessions

Existing-user sign in

New-user account creation

Silent handling of user cancellation

Friendly user-facing error messages

Shared AuthProviderButton presentation for Apple while preserving native iOS authentication

Apple account-lifecycle support:

The native Apple credential's authorization code is sent to the
authenticated apple-auth-token Supabase Edge Function after successful
sign-in. The Edge Function generates the Apple client secret
server-side, exchanges the authorization code with Apple, and stores the
resulting refresh token in the protected apple_auth_tokens table keyed
by Supabase user ID.

Apple Team ID, Key ID, Client ID, and private signing key are stored
only as Supabase Edge Function secrets. The private key is never exposed
to the mobile client.

When an Apple-authenticated user deletes their Top3 account, the
permanent delete-account Edge Function loads the stored refresh token
and calls Apple's token revocation endpoint before deleting the Supabase
Auth user. Revocation failure stops account deletion rather than
silently leaving the Apple authorization active.

The Apple revocation flow was verified end-to-end using a temporary
verification Edge Function. That temporary function and its Settings
test UI were removed after verification. The admin account was
subsequently re-authorized and a fresh stored Apple refresh token was
confirmed.

Google Sign In

Status: ✅ Complete

Supports:

Native Google account selection on iOS

Google Cloud OAuth configuration

Separate iOS and Web OAuth clients

Expo Google Sign-In configuration and iOS URL scheme

Supabase identity-token exchange

Persistent Supabase sessions

Existing-user sign in

New-user account creation

Silent handling of user cancellation

Friendly user-facing error messages

Google-compliant branded button using the approved colour G asset

Google Provider Configuration

Supabase Google authentication is configured with:

Web OAuth Client ID

iOS OAuth Client ID

Web OAuth Client Secret stored only in Supabase

Nonce checks skipped for compatibility with the native iOS Google
Sign-In flow

The Google Client Secret must never be stored in the mobile application,
committed to Git, or added to the app's public environment variables.

Profiles

Profile Notifications

Notification Status

Status: ✅ Complete

Notifications are fully persisted through Supabase.

Supported notification types:

• Likes• Comments• Follows

Implementation includes:

• NotificationProvider• Notifications tab• Bottom-tab unread badge•
Relative timestamps• Actor profile enrichment• Collection title
enrichment• Read / unread state• Mark all as read• Pull-to-refresh•
Navigation to collections• Navigation to public profiles

Database automation includes:

• Like trigger• Comment trigger• Follow trigger

Push Notifications

Status: ✅ Complete

Push delivery is implemented with Expo Notifications, Expo Push Service,
Supabase, a Database Webhook, and the send-push-notification Edge
Function.

Supported push events:

• Likes • Comments • Follows

Implementation includes:

• Intentional notification-permission request during onboarding •
Notifications switch in Settings • Expo push-token registration •
Supabase push_tokens persistence • Token reassignment when the same
device signs into another account • Token deletion on sign-out /
notification disable • Database Webhook on public.notifications INSERT •
Dedicated send-push-notification Edge Function • Dedicated
push_notification_webhook secret-key authentication • Like / Comment tap
routing to Published Top 3 • Follow tap routing to the follower's public
profile • App-resume refresh for Like and Comment state

Verified behavior:

• Like → push → correct List • Unlike → relike → new push • Comment →
push → correct List with current comment state • Follow → push →
follower public profile • Unfollow → refollow → new push • Two physical
devices maintain independent push tokens • Account switching reassigns
the device token correctly • Sign-out removes the device token

Historical notification rows do not permanently suppress legitimate
relikes or refollows. The notifications_unique_like_idx and
notifications_unique_follow_idx indexes were removed; duplicate active
Likes and Follows remain constrained by their underlying relationship
tables.

Persistence

Profile Persistence

Status: ✅ Complete

Profile records are stored in the Supabase profiles table.

Persisted fields include:

id

username

display_name

bio

avatar_url

is_public

created_at

updated_at

The ProfileProvider:

Loads the authenticated user's profile from Supabase

Creates a default profile when one does not exist

Handles fallback usernames when a generated username conflicts

Maps database fields into the application UserProfile type

Optimistically updates local profile state

Rolls back local state if persistence fails

Loads and persists avatar URLs

Profile Avatars

Status: ✅ Complete

Profile avatars are persisted through Supabase Storage.

Implementation includes:

Public avatars Storage bucket

User-specific folder structure based on the authenticated user ID

One replaceable avatar object per user

Public avatar URL stored in profiles.avatar_url

Avatar loading across sessions and devices

Avatar replacement through Storage upsert

Cache-busting query parameter after replacement

Local preview before save

Save flow waits for upload and profile persistence before navigating
away

Loading state while the profile is being saved

Friendly failure alert if upload or persistence fails

"Tap photo to change" affordance

5 MB client-side avatar limit

5 MB bucket-level file-size limit

Restricted image MIME types

Verified persistence after app restart and sign out/sign in

Avatar Storage Policies

The avatars bucket uses scoped Storage policies:

Authenticated users can upload only to their own user-ID folder

Authenticated users can update only objects in their own folder

Authenticated users can delete only objects in their own folder

Authenticated users can select only their own avatar objects, which is
required for replacing an existing object with upsert

Public URLs remain readable because the bucket is public

Broad public object-listing access has been removed

Avatar Storage Helper

lib/supabase/storage.ts provides:

uploadAvatar()

getAvatarPublicUrl()

deleteAvatar()

Avatar uploads use Expo FileSystem's File.arrayBuffer() API and Supabase
Storage.

Supabase

✅ Authentication

✅ Profiles

✅ Profile avatars

✅ Lists / collections persistence

✅ Likes

✅ Comments

✅ Following

✅ Notifications

✅ Push notification tokens

AsyncStorage

Currently used for:

Draft collections

Recent searches

Onboarding state

UI preferences

Realtime

✅ Notifications

✅ Likes

✅ Comments

✅ Following

✅ Creator-scoped moderation content removals

Shared subscription helper: lib/supabase/realtime.ts

The shared Realtime helper passes Postgres change payloads to
subscribers so callers can react to a specific changed row without
automatically re-querying an entire table.

Top3Provider subscribes to moderation_content_removals with a
server-side user_id filter for the authenticated user. The table has RLS
enabled and authenticated users can select only rows where user_id =
auth.uid(). This avoids exposing global moderation-removal activity to
clients and prevents the creator-side removal flow from requiring a full
collections reload.

List Flow

User-facing terminology uses "Lists." Internal implementation may retain
collection naming where it represents existing types, database
structures, helpers, or file names.

Recent improvements:

New users can create their first list while signed out before creating
an account.

The onboarding list and pending-publish state survive the authentication
handoff.

After publishing, onboarding introduces the relationship between
individual Lists and the community Overall ranking using a synchronized
Lists → Overall toggle, headline, and card transition.

The Overall onboarding card preserves the same category-specific artwork
proportions and media-preview controls as the published-list card, and
explains how many published posts contribute to the ranking.

Taste Match onboarding follows the Overall explanation and uses an
animated percentage that begins counting as the card fades in.

Account deletion removes the authenticated account through the
delete-account Supabase Edge Function, signs the user out, and resets
local welcome state so a deleted user returns to onboarding. For
accounts with a stored Apple refresh token, the Edge Function revokes
the user's Sign in with Apple authorization before deleting the Supabase
Auth user.

The obsolete standalone Welcome screen has been removed.

Recent improvements:

Shared PageHeader across Create, Search, Collection, authentication, and
Edit Profile screens

PageHeader supports left- and centre-aligned layouts

Shared Chip component for categories, topics, and search suggestions

Standardized spacing, typography, and page hierarchy

Curated search suggestions remain until a category/topic reaches 50
published collections, then become community-driven

Shared search provider registry routes Movies, TV, Books, Video Games,
Songs, Albums, Artists, and Podcasts through one application-level search
contract

Songs, Albums, and Artists are separate application categories backed by
Apple Music search experiences

Podcasts is an application category backed by Apple's iTunes Search /
Lookup APIs and Apple Podcasts chart feed, with episode preview lookup
and Apple Podcasts show links

Search for Songs, Albums, and Artists uses Apple Music through a Supabase
Edge Function with server-side developer-token authentication

Song suggestions use Apple Music genre-specific chart data when a Song
topic is selected, with evergreen ranking improvements that reduce
over-reliance on what is currently popular.

The Music suggestion provider builds a larger popular-song pool for the
existing five-at-a-time suggestion / Shuffle experience.

Genre-specific popular suggestions trust the selected Apple Music genre
chart rather than applying a second genreNames metadata filter that
could incorrectly remove valid chart songs.

Create List keeps all supported topics visible even when the user has
already published a list for that topic.

Apple Music search results are normalized into the shared Top3Item shape
and variant grouping reduces duplicate recordings while preserving
meaningful variants.

Album suggestions were refined toward long-term / evergreen records
rather than primarily current popularity.

Artist suggestions were refined toward long-term / canonical artists
rather than primarily current popularity.

Album search results are enriched with a representative track preview
URL where Apple Music provides a usable preview.

Artist search results are enriched with a representative popular-song
preview URL where Apple Music provides a usable preview.

Artist canonical-result enrichment uses Apple Music topResults
suggestions to recover authoritative artist artwork and genre metadata
when generic search returns a weaker same-name result.

Artist ranking and deduplication prioritize the canonical exact-match
Apple Music artist result and remove weaker duplicate exact-name
entries.

Music-related SearchResultSkeleton artwork uses the same square
presentation as Music search-result artwork.

Expanded Song topic coverage with Blues, Classical, Folk, Latin, Metal,
and Reggae, while keeping Soundtrack out of Songs.

Added Apple Music genre aliases to improve matching between Top3 Song
topics and Apple Music genre naming.

Top3Item supports previewUrl so Apple Music song previews can travel
with selected and persisted collection items.

Added shared song preview playback through AudioPreviewProvider and Expo
Audio.

Song previews support play/pause controls in Search, RankedItemCard,
Top3Card, Overall ranking rows in Category Feed, and Community / Overall
Top3 ranking rows, with one active preview at a time across the app.

Configured song previews to play in iOS silent mode.

Added shared category artwork rules and standardized Music artwork as 64
× 64 while preserving a 64 px artwork width across current categories,
including Overall ranking presentations.

Added Movie and TV trailer playback through TMDb video metadata and
in-app YouTube WebView playback.

Added Movie / TV trailer controls to Search, RankedItemCard, Top3Card,
Overall ranking rows in Category Feed, and Community / Overall Top3
ranking rows.

Added trailer URL caching and availability-aware play buttons so
controls are hidden when TMDb has no usable trailer.

Starting a trailer stops any active Music audio preview.

Collection title generation is centralized in
utils/build-collection-title.ts and uses the shared Top 3 Category •
Topic format for topic-specific collections.

Search uses a 200 ms delayed provider-search trigger across the current
category providers.

Video game search uses IGDB through a Supabase Edge Function, including
prefix fallback and relevance scoring for partial-title searches.

Book search includes improved edition deduplication and relevance
handling so distinct titles are not incorrectly collapsed by partial
title matches.

Books use curated popular suggestions where appropriate rather than
relying only on generic provider search results.

Feed supports pull-to-refresh without returning to the full
initial-loading state.

Personalized feed recommendations include Taste Match recommendation
explanations derived from shared ranked picks.

Recommendation explanation blocks on Top3Card are tappable and navigate
to the recommended user's Taste Match details.

Taste Match details animate the match percentage on load with eased
pacing near the final score.

Taste Match presentation uses the shared purple accent for match
information and recommendation messaging.

Dark mode follows the system appearance through useAppColors(), with
AppText providing shared semantic text roles across the active UI.

Book, trailer, and audio preview sheets intentionally invert the
application theme through usePreviewSheetColors().

Discover category and genre search results use the shared
DiscoverListCard component, so search results and suggestion cards share
the same visual treatment. Discover matching also supports the restored
Podcasts category and improved category/topic matching.

Sharing & Analytics

Status: ✅ Complete for current V1 scope

Published individual Lists can be shared through the native iOS Share
Sheet from Feed, Profile, Category Feed list cards, and Published Top 3
detail.

Overall community rankings can also be shared from Category Feed. Shared
Overall deep links preserve category, topic, and view=overall so
recipients land directly on the Overall ranking.

Deep links currently use the Top3 custom URL scheme. Logged-out
recipients who already have Top3 installed can open shared published
Lists and Overall rankings.

Supabase anonymous access to collections is deliberately limited to
SELECT access for published, non-removed collections through table
grants plus Row Level Security. Drafts remain inaccessible to anonymous
users.

Universal Links and a public web fallback for shared Lists / Overall
rankings remain deferred until post-launch. The production domain is now
top3taste.com; V1 sharing continues to use the existing Top3 custom URL
scheme for installed-app recipients.

Amplitude analytics is implemented for the current V1 event scope. The
collection_shared event is recorded only when the native Share Sheet
reports a completed share; dismissing the Share Sheet does not record
collection_shared.

collection_shared includes source attribution for:

• feed • profile • category_feed • published_detail • overall

The current analytics event set covers account creation and onboarding,
collection lifecycle actions, search and item activity, discovery and
profile activity, follows, likes, comments, Taste Match, collection
views, notification opens, and successful collection shares.

Feed Architecture & Scalability

Current V1 implementation:

• services/post-service.ts retrieves the complete published-post dataset
through getPublishedPosts().

• Published posts are hydrated client-side. If a persisted item is
missing artwork, hydration can fall back to searchByCategory(), with an
in-memory hydrated-item cache reducing repeated provider lookups during
the session.

• utils/build-personalized-feed.ts constructs the personalized Feed on
the client from the available published posts.

• The main chronological portion contains the current user's posts and
posts from followed users.

• Taste Match recommendations are also calculated client-side. The
current recommendation service groups the available post dataset by
author and uses calculateTasteMatch() to compare eligible users.

• Recommendations currently insert one suggested post after every three
priority posts when recommendations are available.

Scalability decision:

The current architecture is intentionally retained for V1 launch so Top3
can begin gathering real-user usage data before a larger Feed migration.
It is considered suitable for initial low-volume usage, not for a very
large published-post corpus.

The target post-launch architecture is a cursor-paginated,
server-generated Feed that returns only a small page of ready-to-render
entries at a time. Follow relationships and recommendation candidate
selection should be handled server-side / database-side rather than
requiring the phone to download the global published-post dataset.

Taste Match ranking rules should be preserved, but candidate generation
must be bounded at scale. Longer-term optimization may include
incrementally precomputed taste relationships rather than comparing the
current user with every author when the Feed opens.

Persisted collection items should normally contain the artwork and
metadata needed to render them. View-time external-provider hydration
should not become a dependency of the large-scale Feed path.

A partial Postgres index named collections_published_feed_idx has been
added for published, non-removed collections using published_at DESC,
user_id, and id. It supports the planned cursor-paginated Feed while
avoiding index entries for drafts and removed collections.

Future Feed pagination and server-side recommendation work is
deliberately deferred until after V1 launch. This is an explicit product
/ architecture decision, not forgotten technical debt.

Current Source of Truth

User-facing product terminology

✅ Lists is the preferred product term

Internal collection naming remains valid where it describes existing
implementation architecture

Onboarding & account lifecycle

✅ Signed-out first-list creation

✅ Persistent onboarding collection and authentication intent

✅ Email confirmation callback

✅ Pending first-list publish after authentication

✅ Lists → Overall onboarding education

✅ Taste Match onboarding education

✅ Account deletion

✅ Sign in with Apple authorization-code capture and server-side
refresh-token storage

✅ Apple authorization revocation before deletion for
Apple-authenticated accounts

✅ Local onboarding reset after account deletion

Authentication & account recovery

✅ Forgot-password entry from Email Sign In

✅ Supabase password-reset email request

✅ Open Email App recovery handoff

✅ Password-recovery deep-link session handling

✅ Dedicated Reset Password flow

✅ Friendly same-password validation

Shared Supabase-backed data

✅ Authentication

✅ Profiles

✅ Profile avatars

✅ Collections

✅ Likes

✅ Comments

✅ Following

✅ Notifications

✅ Push notification tokens and Like / Comment / Follow push delivery

Real community experiences

✅ Feed

✅ Discover

✅ Community

✅ Taste Match

Design system & media

✅ System-aware light / dark mode

✅ Shared AppText semantic typography

✅ Shared useAppColors() semantic colour architecture

✅ Inverted Book / Trailer / Audio preview-sheet themes

✅ Shared Apple Music / Apple Podcasts audio preview sheet

Categories & onboarding

✅ Podcasts is an active category

✅ Onboarding categories derive from TOP3_CATEGORIES and sort alphabetically

✅ Discover category / genre results use shared DiscoverListCard presentation

Sharing & analytics

✅ Published List sharing

✅ Overall ranking sharing

✅ Deep-link routing to shared Lists and Overall rankings

✅ Logged-out access to published, non-removed shared content for
installed-app recipients

✅ Amplitude analytics implemented for current V1 scope

✅ Successful-share tracking with source attribution

➡️ Universal Links / public web fallback deferred until post-launch; the
production domain is already top3taste.com

Moderation

✅ Reported-list and reported-comment moderation workflow

✅ Moderator Remove Content action

✅ Removed collections excluded by removed_at filtering

✅ moderation_content_removals event table with authenticated
user-scoped RLS

✅ Creator-side Realtime eviction of moderated collections / posts from
Top3Provider local state

✅ V1 prohibited-content filtering for comments, display name, username,
and bio

✅ Server-side Supabase enforcement using content_filter_terms and
contains_blocked_content(text)

✅ Conservative 49-term production hard-block list installed and
verified

✅ Top3-styled rejection messaging with entered text preserved for
correction

✅ Blocked-user filtering applied across relevant Top3 content,
discovery, social, Taste Match, notification, and profile surfaces

✅ V1 popup review complete

✅ Native Alert.alert usage removed from app, components, context, and
services

✅ Shared Top3 ActionSheet pattern used for reviewed confirmation,
destructive, success, error, validation, authentication, collection,
reporting, and moderation flows

Feed scalability

⚠️ V1 Feed currently retrieves the complete published-post dataset and
builds personalization / Taste Match recommendations client-side

✅ collections_published_feed_idx added for the future published Feed
query

➡️ Cursor-paginated, server-generated Feed intentionally deferred until
post-launch and classified as a high-priority scalability initiative

Recent Milestones

September 16, 2026

Dark Mode, Podcasts & Discover Integration

Completed the active light / dark mode architecture using AppText,
useAppColors(), semantic colours, and automatic system appearance.

Added intentional inverted theming for Book, Trailer, and Audio preview
sheets through usePreviewSheetColors().

Refined Apple, Google, and Email provider-choice presentation so Sign In
and Create Account share the same authentication-button system while
preserving the existing native provider authentication services.

Restored the onboarding intro handoff after the dark-mode migration. The
intro icon now remains stationary in the intro stage and fades before the
category-selection screen.

Changed onboarding category generation to derive from TOP3_CATEGORIES
and sort alphabetically automatically.

Restored Podcasts onto feature/dark-mode. Added podcast search,
suggestions, square artwork, Apple podcast identifiers / links, and
on-demand episode audio previews through the shared AudioPreviewProvider
and audio-preview-sheet.tsx.

Improved Discover search matching and unified category / genre search
results with DiscoverListCard so search-result cards match suggestion
cards.

Verified the affected flows on a physical iPhone and verified npm run
typecheck passes.

Committed and pushed:
• c5362d8 --- Add dark mode and inverted preview themes
• dca2bab --- Refine auth buttons and restore onboarding flow
• 6b2acfa --- Add podcast category and previews
• ccee6d7 --- Improve Discover search matching
• 92106eb --- Unify Discover search result cards

September 10, 2026

V1 Launch Infrastructure & Final Polish

Production iOS Build 6 remains the current TestFlight release candidate
and has been submitted for external TestFlight Beta App Review. Build 7
is intentionally deferred until remaining launch-critical checks are
complete.

Launched the production Top 3 website at top3taste.com, including the
support/legal launch surfaces and the branded HTTPS email-confirmation
callback at top3taste.com/auth-callback/.

Configured custom Supabase SMTP through Resend using the verified
email.top3taste.com sending domain and added branded account-confirmation,
password-reset, and password-changed email templates.

Verified the account-confirmation flow from email → Supabase verification
→ branded web callback → user-triggered Open Top 3 action → existing app
auth callback.

Added conservative common-domain typo suggestions during email signup.
Verified the ActionSheet correction flow on-device. Committed and pushed
150726b --- Add email domain typo suggestions.

Updated Search so tapping an Apple Music audio preview dismisses the
keyboard before toggling playback. Verified on-device and with npm run
typecheck. Committed and pushed fa8353a --- Dismiss keyboard when playing
audio previews.

September 1, 2026

Push Notifications

Implemented Expo push notifications for Likes, Comments, and Follows
using Expo Notifications, Expo Push Service, Supabase push-token
persistence, a Database Webhook on notification INSERT events, and the
send-push-notification Edge Function.

Added intentional notification permission UX to onboarding and Settings,
authenticated push-token registration / reassignment, and token cleanup
on sign-out.

Verified push delivery and tap routing across two physical devices. Like
and Comment pushes open the correct published List; Follow pushes open
the follower's public profile.

Added app-resume refresh behavior for Like and Comment state so
notification-driven navigation reflects current social state, and
corrected comment profile enrichment so uploaded avatars display with
comments.

Removed permanent notification-level Like and Follow uniqueness indexes
so a genuine unlike → relike or unfollow → refollow can create a new
notification and push while active relationship tables continue to
prevent duplicate active actions.

Created and deployed the dedicated push_notification_webhook secret key
for Database Webhook authentication, updated the Edge Function to
require that named secret, verified delivery with the replacement key,
and revoked the previously exposed key.

Verified npm run typecheck passes. Committed and pushed 101e8cb --- Add
push notifications and refine onboarding, followed by 7759102 --- Use
dedicated webhook secret for push notifications.

August 30, 2026

Design System & Onboarding Polish

Completed the active-UI typography audit and standardized matching text
roles on shared semantic typography tokens. Refined semantic colour
usage and shared controls, centralized avatar presentation through
UserAvatar, and polished the native splash → onboarding handoff with
aligned production icon and wordmark assets and staged fade-in
behaviour.

Verified npm run typecheck passes. Committed and pushed 900bc0b ---
Standardize UI system and refine onboarding.

August 25, 2026

Blocked-User Filtering & Popup Standardization

Applied blocked-user filtering across Top3 so blocked relationships are
respected consistently across relevant content, ranking, social
discovery, Taste Match, notification, and profile experiences.

Committed and pushed 61ef627 --- Apply blocked user filtering across
Top3.

Completed the V1 popup review and standardized reviewed popup flows on
the shared Top3 ActionSheet pattern.

Removed remaining native Alert.alert calls from app, components,
context, and services.

Verified npm run typecheck passes after the completed popup conversion.

Verified the final project-wide Alert.alert grep returns zero matches.

Committed and pushed c3d3b7f --- Standardize popups with Top3 action
sheets.

August 24, 2026

Apple Account Deletion & Authorization Revocation

Added the authenticated apple-auth-token Supabase Edge Function to
exchange the authorization code returned by native Sign in with Apple
for an Apple refresh token.

Added protected server-side persistence of Apple refresh tokens in
apple_auth_tokens, keyed by the authenticated Supabase user ID.

Configured Apple Team ID, Key ID, Client ID, and private signing key as
Supabase Edge Function secrets.

Extended the permanent delete-account Edge Function so Apple
authorization is revoked through Apple's /auth/revoke endpoint before
the Supabase Auth user is deleted.

Made Apple revocation failure stop account deletion so Top3 does not
silently delete the local account while leaving the Apple authorization
active.

Verified Apple refresh-token acquisition and persistence end-to-end.

Verified Apple authorization revocation end-to-end with a temporary
apple-auth-revoke-test Edge Function, then removed the temporary
deployed function, local function folder, and Settings test UI.

Re-authorized the admin Apple account after testing and confirmed a
fresh refresh token was stored successfully.

Verified deno check passes for apple-auth-token and delete-account.

Verified npm run typecheck passes.

Committed and pushed the completed application checkpoint e285efc and
housekeeping checkpoint f8c62c3. The working tree was verified clean.

August 22, 2026

Sharing, Deep Links & Analytics

Added native iOS sharing for published individual Lists across Feed,
Profile, Category Feed list cards, and Published Top 3 detail.

Added sharing for Overall community rankings from Category Feed.

Added deep-link routing for Overall rankings using category, topic, and
view=overall parameters and verified shared Overall links land on the
Overall view.

Enabled logged-out recipients with Top3 installed to load shared public
content by adding deliberately restricted anonymous SELECT access for
published, non-removed collections. Drafts remain protected by Row Level
Security.

Completed the current V1 Amplitude analytics instrumentation.

Added collection_shared tracking that fires only after a completed
native Share Sheet action and does not fire when the Share Sheet is
dismissed.

Added collection_shared source attribution for feed, profile,
category_feed, published_detail, and overall.

Verified the share events and source properties in Amplitude Live
Events.

Verified npm run typecheck passes after the sharing analytics rollout.

Universal Links / public web fallback for shared Lists / Overall rankings
remain intentionally deferred until post-launch; the production domain is
top3taste.com.

August 21, 2026

V1 Prohibited-Content Filtering

Completed and verified the V1 automated prohibited-content filtering
layer for comments and the free-form profile fields display name,
username, and bio.

Added server-side Supabase enforcement and the shared
content_filter_terms table with a conservative 49-term production
hard-block list.

Verified contains_blocked_content(text) normalizes case and punctuation
and matches normalized whole terms / phrases rather than unsafe raw
substrings.

Removed the temporary top3filtertest proof-of-concept term after
production verification.

Verified database acceptance tests for normal text, direct threats, case
and punctuation variations, embedded prohibited phrases, and the
legitimate title "Kill Bill."

Verified end-to-end on iPhone that prohibited comments are not
published, the Top3-styled "Comment not posted" ActionSheet appears, and
entered text remains available for correction.

Verified prohibited-content rejection for profile display name,
username, and bio.

Consolidated Published Top 3 comments onto the shared CommentsSheet:
removed the inline comments section / bottom composer and made the
comment icon open CommentsSheet consistently with other list surfaces.

August 20, 2026

Moderation Removal & Feed Scalability Review

Completed and verified the moderator Remove Content flow for reported
lists.

Removed collections are filtered from collection and published-post
reads using removed_at.

Added moderation_content_removals as the event source for creator-side
moderation removal propagation.

Granted authenticated SELECT access to moderation_content_removals,
enabled RLS, and added a policy restricting users to rows where user_id
= auth.uid().

Updated the shared Realtime helper to pass Postgres change payloads to
subscribers.

Added a user-scoped moderation_content_removals subscription to
Top3Provider. INSERT events for removed posts evict the affected
collection from lists, remove its corresponding post from posts, and
clear currentListId when necessary without reloading the full
collections dataset.

Verified on device that moderated creator content is removed from
Profile / local list state and does not remain available as stale
published content in the Create flow.

Reviewed Feed scalability and confirmed that the current V1 Feed
retrieves the complete published-post dataset, hydrates posts
client-side, and performs personalized Feed / Taste Match selection
client-side.

Decided to retain the current Feed architecture for initial V1 launch
and real-user validation rather than completing a speculative
large-scale Feed rewrite before App Store release.

Defined cursor-paginated, server-generated Feed delivery with bounded
server-side recommendation candidate generation as a high-priority
post-launch scalability direction.

Added collections_published_feed_idx, a partial index over published,
non-removed collections using published_at DESC, user_id, and id, to
support the future paginated Feed path.

Verified npm run typecheck passes after the Realtime moderation-removal
changes.

August 17, 2026

Password Recovery

Added Forgot password? to Email Sign In.

Added a dedicated Forgot Password screen that validates the user's email
address and requests a Supabase password-reset email.

Added a Check your email success state with an Open Email App action
that reuses the existing message:// email-client pattern.

Added a dedicated Reset Password screen that establishes the recovery
session from the password-reset deep link and lets the user choose and
confirm a new password.

Added friendly handling when the submitted password matches the
account's current password so the expected validation case does not
trigger the Expo development error overlay.

Verified the complete forgot-password flow end-to-end on device,
including successful password changes, sign-in with the changed
password, reuse of a previously used password in a later reset, and
clean same-password validation.

Verified npm run typecheck passes.

Committed and pushed checkpoint db8b367 --- Add forgot password flow.

August 17, 2026

Onboarding & Account Flow

Completed and polished the redesigned signed-out onboarding flow.

New users can build their first Top 3 list before account creation, with
the list preserved while authentication is completed.

Added the email confirmation auth callback and pending-publish handoff
so the first list is published after the authenticated session is
established.

Added the post-publish onboarding sequence that transforms from Lists to
Overall and then introduces Taste Match.

Synchronized the Lists → Overall toggle, heading, supporting copy, and
card crossfade.

Refined the Overall onboarding card to match the published-list card
layout, preserve category-specific artwork sizing, and retain applicable
media preview controls.

Refined the Taste Match onboarding score so it begins counting from 0
while the card fades into view.

Removed the obsolete standalone Welcome route and WelcomeScreen
component.

Added account deletion through the delete-account Supabase Edge Function
and reset local welcome state after deletion.

Standardized "Lists" as the preferred user-facing term while preserving
existing collection terminology where it remains part of the internal
implementation.

Improved the browser → app email-confirmation handoff by keeping the
verification presentation consistent while the pending onboarding list
is published.

Verified the complete staged working state with npm run typecheck.

Committed and pushed checkpoint 85d2794 --- Complete onboarding and
account flow.

August 13, 2026

Onboarding & Video Games Search

Enabled Video Games search during signed-out onboarding by changing the
Video Games Edge Function wrapper from user authentication to
publishable-key authentication.

Renamed application-facing Video Games integration paths from
providers/games.ts and lib/supabase/igdb.ts to providers/video-games.ts
and lib/supabase/video-games.ts.

Renamed the Supabase Edge Function from igdb-search to video-game-search
and updated supabase/config.toml and the client invocation accordingly.

Kept IGDB-specific naming inside the Edge Function implementation where
it accurately describes the external provider.

Deployed video-game-search with JWT gateway verification disabled and
verified Video Games search works on device while signed out during
onboarding.

Removed the old deployed igdb-search Edge Function after verifying the
renamed endpoint.

Verified npm run typecheck and the Video Games Edge Function Deno check
pass.

August 12, 2026

Movie & TV Trailer Playback

Added TMDb Movie and TV trailer lookup.

Added in-app YouTube playback through react-native-webview.

Added Movie and TV trailer controls to Search, RankedItemCard, Top3Card,
Community / Overall Top3, and Category Feed Overall.

Preserved Apple Music preview controls across the same shared item
surfaces.

Added a black full-screen trailer modal with a vertically centered 16:9
player.

Added the refined subtle circular close control positioned above the
trailer player.

Delayed and faded in the close control after the trailer WebView
finishes loading.

Added Movie / TV trailer URL caching in providers/movies-and-tv.ts.

Added getCachedTrailerAvailability() for read-only trailer availability
state.

Added availability pre-checks so Movie / TV play buttons are hidden when
TMDb has no usable YouTube trailer.

Verified Search trailer availability behavior on device.

Verified RankedItemCard trailer availability behavior on device.

Verified Top3Card trailer availability behavior across Feed, Profile,
Published Top 3, and Category Feed Lists.

Verified Community Top3 trailer availability behavior.

Verified Category Feed Overall trailer availability behavior and
approved the refined Overall card layout.

Verified Movie, TV, and Music media controls continue to work across the
supported surfaces.

Verified npm run typecheck passes after the completed rollout.

Known limitation: some YouTube trailers may still be blocked by country
/ region even when TMDb identifies a trailer as available. Regional
YouTube validation is deferred because Top3 does not currently maintain
user country / location information.

August 11, 2026

Music / Albums & Artists

Expanded the Apple Music integration beyond Songs to support Album and
Artist search and suggestion experiences.

Refined Album and Artist suggestions to favor evergreen / canonical
choices rather than over-weighting current popularity.

Updated Song suggestion logic to use the same more evergreen discovery
philosophy.

Added representative track preview enrichment to Album results.

Added representative popular-song preview enrichment to Artist results.

Added Apple Music topResults canonical Artist enrichment so
authoritative artist artwork and genre metadata can replace weaker
generic-search exact-name matches.

Added Artist ranking and deduplication so canonical exact matches rank
first and duplicate same-name results are removed.

Verified the canonical Nirvana Artist result now resolves correctly with
Apple Music artwork, Alternative genre metadata, and preview playback.

Updated music-related SearchResultSkeleton artwork to square dimensions
while preserving portrait skeleton artwork for non-Music categories.

Validated the Apple Music Edge Function repeatedly with Deno and
deployed the updated apple-music-search function to Supabase.

Verified npm run typecheck passes.

August 10, 2026

Discovery, Recommendations & Search Quality

Improved Google Books search relevance and edition deduplication so
distinct books with overlapping title words remain discoverable.

Added curated book suggestions for stronger default discovery.

Completed the shared Video Games search path through IGDB and improved
generic game suggestions and partial-title search quality.

Refined personalized Feed recommendations and Taste Match recommendation
explanations.

Made the full recommendation explanation block on Top3Card tappable and
connected it to the recommended user's Taste Match screen.

Taste Match

Added an animated count-up for the Taste Match percentage.

Refined the animation pacing so it slows naturally as it approaches the
final score.

Updated Taste Match presentation with a white summary card, shared
purple accent treatment, matching keylines, and tighter ranked-pick
spacing.

Refined recommendation messaging styling and spacing.

Feed

Added native pull-to-refresh to the Home feed.

Refresh reloads published posts and author data without showing the full
initial-loading state.

Product & UI

Added and refined Settings, About, and Privacy screens.

Added reusable SearchInput, Card, SecondaryActionPill, and SectionHeader
UI components.

Continued consolidation of shared colours, spacing, and presentation
patterns.

Checkpoint

Verified npm run typecheck passes.

Committed and pushed checkpoint f833160 --- Polish discovery,
recommendations, and social experience.

Music / Songs

Added Music as an application category with Songs as the initial topic.

Added providers/music.ts and lib/supabase/apple-music.ts.

Added the authenticated Supabase Edge Function apple-music-search.

Added server-side Apple Music developer-token generation using Supabase
Edge Function secrets.

Added Apple Music song search, artwork, artist metadata, and normalized
Top3Item results.

Added variant grouping to reduce duplicate song recordings while
preserving meaningful versions and covers.

Integrated Music into the shared providers/search.ts registry and Search
screen.

Centralized collection-title generation in
utils/build-collection-title.ts.

Standardized topic-specific titles as Top 3 Category • Topic.

Verified the Music → Songs create, search, select, and publish flow in
the app.

Verified npm run typecheck passes.

Committed and pushed checkpoint 0fb9fb6 --- Add Apple Music song
collections.

Apple Music Search & Song Previews

Expanded Song topic coverage with Blues, Classical, Folk, Latin, Metal,
and Reggae.

Kept Soundtrack out of the Songs topic set.

Added genre aliases to improve Apple Music search behavior across the
supported Song topics.

Added previewUrl to Top3Item and preserved preview URLs through
collection selection and persistence.

Added Expo Audio and a shared AudioPreviewProvider.

Configured preview playback to work while iOS is in silent mode.

Added shared play/pause preview controls to Search results,
RankedItemCard, and Top3Card.

Enforced one active song preview at a time across the application.

Added constants/category-artwork-rules.ts as the shared artwork sizing
source of truth.

Standardized Music artwork as square 64 × 64 across Search,
RankedItemCard, and Top3Card while preserving 64 × 96 portrait artwork
for Movies, Books, TV Shows, and Video Games.

Verified newly created and published Songs collections retain preview
URLs and display working preview controls.

Confirmed older development collections created before previewUrl
support do not display preview controls because that field was not
persisted in their historical item data.

Verified npm run typecheck passes.

Committed and pushed checkpoint a492204 --- Add Apple Music search and
song previews.

Music Suggestions & Overall Rankings

Added Apple Music popular song suggestions to the shared
popular-suggestions provider registry.

Added genre-aware Apple Music chart suggestions for Song topics.

Popular song suggestions use a larger result pool that feeds the
existing five-at-a-time suggestion and Shuffle experience.

Removed the secondary genreNames filter from genre-chart suggestions so
valid songs from Apple Music's selected genre chart are not incorrectly
discarded.

Updated Create Collection so all supported topics remain visible
regardless of whether the user has already published a collection for
that topic.

Extended shared category artwork rules to Overall ranking rows in
Category Feed and Community / Overall Top3.

Extended shared AudioPreviewProvider playback controls to those Overall
ranking rows.

Removed temporary Community Top3 debugging output while preserving its
ranking functionality and shared artwork / audio integrations.

Verified the updated Apple Music Edge Function with Deno validation and
deployed apple-music-search to Supabase.

Verified npm run typecheck passes.

Committed and pushed checkpoint 6e59f6d --- Improve music suggestions
and overall rankings.

August 7, 2026

Video Game Search

Replaced RAWG with IGDB after RAWG repeatedly returned Cloudflare HTTP
522 origin failures.

Created the authenticated Supabase Edge Function igdb-search.

Stored Twitch Client ID and Client Secret as Supabase Edge Function
secrets.

Added server-side Twitch OAuth token acquisition and in-memory token
caching.

Added IGDB search filtering to exclude secondary content such as DLC,
expansions, bundles, and mods where possible.

Added title relevance scoring so exact matches rank above loosely
related results.

Added prefix fallback search so partial queries such as Valo can return
Valorant.

Added IGDB cover art, release year, and normalized five-star ratings.

Removed the RAWG provider from the active application.

Removed the RAWG API key from .env.

Removed RAWG-specific genre IDs from constants/top3-categories.ts.

Search Architecture

Added providers/search.ts as the shared category-to-provider registry.

Moved app/search.tsx to the shared provider registry.

Moved services/post-service.ts hydration to searchByCategory().

Added reusable hooks/use-debounced-value.ts.

Standardized search debounce at 300 ms across Movies, TV, Books, and
Video Games.

Preserved provider-specific behavior inside TMDB, Google Books, Open
Library, and IGDB integrations.

Tooling

Initialized Supabase CLI support in the project.

Added Supabase Edge Function development configuration.

Installed and configured Deno for Edge Function validation in VS Code.

Separated Expo TypeScript validation from Deno Edge Function validation.

Authentication Stabilization

Added an explicit Supabase session refresh during startup authentication
initialization.

The intermittent JWT issued at future startup error is being monitored
to confirm whether the refresh fully resolves it.

August 6, 2026

Stabilization

Fixed authentication initialization race conditions.

Added authentication guards before profile and collection queries.

Prevented anonymous Supabase requests during sign out.

Improved sign-out flow.

Replaced technical sign-in errors with friendly user-facing
authentication messages.

Settings & Profile

Moved Edit Profile into Settings.

Moved Privacy into Settings.

Removed the Edit Profile button from the Profile screen.

Redesigned Sign Out as a standalone action.

Refined Settings, Profile and Privacy layouts.

Follow Requests

Updated follow request copy to "requested to follow you".

Removed usernames from request cards.

Replaced the decline button with a compact close icon.

August 4, 2026

Notifications

Added Supabase-backed notifications.

Added NotificationProvider.

Added Notifications tab.

Added unread badge.

Added relative timestamps.

Added actor profile enrichment.

Added collection enrichment.

Added "Mark all as read".

Added navigation from notifications.

Added automatic database triggers for Likes, Comments, and Follows.

Verified end-to-end notification flow.

Profile Avatars

Added avatar_url to the Supabase profiles table.

Created the public avatars Storage bucket.

Added scoped upload, update, delete, and authenticated select policies.

Removed broad public object-listing access.

Added bucket-level file-size and MIME type restrictions.

Added lib/supabase/storage.ts.

Added persistent avatar uploads using Expo FileSystem and Supabase
Storage.

Added avatar URL persistence through ProfileProvider.

Added avatar loading across sessions and devices.

Added cache-busting when replacing an avatar.

Added rollback behaviour when avatar upload or profile persistence
fails.

Added a saving state to Edit Profile.

Added client-side 5 MB validation.

Added "Tap photo to change".

Verified avatar persistence after app restart and sign out/sign in.

Authentication Experience

Added a dedicated provider-choice Sign In screen.

Standardized Apple, Google, and Email options across account creation
and sign in.

Added the official native Apple authentication button.

Added a Google-compliant branded authentication button.

Added a reusable Email authentication button.

Routed signed-out users to the provider-choice Sign In screen.

Preserved dedicated Email Sign In and Email Sign Up forms.

Standardized authentication screens with ScreenHeader and PageHeader.

Removed unnecessary back navigation from top-level provider-choice
screens.

Retained back navigation on secondary email form screens.

Design System

Expanded PageHeader to support left and centre alignment.

Applied PageHeader to authentication and Edit Profile screens.

Clarified the responsibilities of ScreenHeader and PageHeader.

Continued migration away from duplicated title and subtitle
implementations.

Tooling

Added the approved Google colour G SVG asset.

Added React Native SVG Transformer support.

Added metro.config.js.

Added SVG TypeScript declarations.

Added Expo FileSystem for avatar uploads.

July 31, 2026

Authentication

Completed native Sign in with Apple.

Completed native Sign in with Google.

Configured Apple Developer and Google Cloud authentication requirements.

Configured Apple and Google providers in Supabase.

Added persistent Supabase sessions for Apple and Google users.

Integrated both providers into the existing authentication service.

Preserved the existing email authentication and verification flow.

Added silent cancellation handling for Apple and Google sign-in.

Replaced technical authentication alerts with friendly user-facing
messages.

Google Sign In

Added @react-native-google-signin/google-signin.

Added Google Sign-In Expo config plugin.

Added the reversed iOS client ID URL scheme.

Added public iOS and Web Google Client IDs to the application
environment.

Created separate Google Cloud iOS and Web OAuth clients.

Added both accepted Google OAuth audiences to Supabase.

Enabled Supabase nonce-check compatibility for the native iOS flow.

Built and installed a new EAS iOS development client.

Feed

Added an authentication guard before loading published collections.

Eliminated the first-login authentication race condition.

Prevented anonymous collection queries during session initialization.

Preserved secure Row Level Security policies.

Design System

Introduced reusable PageHeader.

Introduced reusable Chip.

Standardized Create, Search, and Collection layouts.

Unified category, topic, and search suggestion chips.

Continued migration away from duplicated UI components.

Known Technical Debt

High Priority

Monitor the intermittent Supabase JWT issued at future startup error
after adding an explicit session refresh during authentication
initialization.

Post-launch Feed scalability: replace complete published-post retrieval
and client-side Feed construction with cursor-paginated,
server-generated Feed pages before published collection volume makes the
current approach materially expensive.

Post-launch recommendation scalability: bound Taste Match candidate
generation server-side and evaluate incremental / precomputed taste
relationships as usage grows. Do not design the large-scale
recommendation path around downloading every user's published posts to
the client.

Post-launch metadata scalability: avoid making view-time external search
provider hydration a dependency of Feed rendering; persist render-ready
collection-item metadata wherever practical.

Medium Priority

Add Universal Links and a public web fallback for shared Lists / Overall
rankings after V1 launch so recipients without the app installed have a
useful destination. The production domain is already top3taste.com.

Scope AsyncStorage keys by authenticated user where appropriate.

Improve optimistic rollback behaviour where needed.

✅ Supabase Realtime implemented for Likes, Comments, Following, and
Notifications.

Review whether the Google nonce compatibility setting should be hardened
in a future authentication pass.

Add avatar removal from the Edit Profile experience if required.

Consider image resizing or compression beyond Image Picker quality
settings if avatar storage or bandwidth becomes significant.

Low Priority

Review legacy Expo template files.

Remove placeholder services and unused routes.

Remove packages that are no longer required after implementation review.

Continue auditing isolated hard-coded colours and spacing as new surfaces
are added; active light / dark mode now uses shared semantic colour and
typography architecture.

Consider regional YouTube trailer validation if Top3 later introduces a
reliable user country / region source. Current trailer availability
checks only confirm that TMDb returns a usable YouTube trailer and do
not guarantee country-specific playback.

Development Workflow

Every feature should follow this process:

Discuss architecture.

Build one complete vertical slice.

Modify as few files as practical.

Prefer complete file replacements.

Run npm run typecheck.

For Supabase Edge Functions, run the function-specific Deno validation
command, for example:

deno check --config supabase/functions/video-game-search/deno.json
supabase/functions/video-game-search/index.ts

Run npm run lint.

Test thoroughly.

Commit.

Push.

Update documentation when the application state has materially changed.

Notes for Future Chats

Before making recommendations:

Read this document first.

Treat the current codebase as the source of truth.

Do not recommend rebuilding implemented features.

Ask before assuming functionality is missing.

Discuss architecture before implementation.

Proceed one focused step at a time.

Do not automatically choose the next major feature without reviewing the
roadmap and current product state.

Remember that Authentication, Profiles, Profile Avatars, Lists /
collections, Likes, Comments, Following, Notifications, and push
notification tokens are fully persisted through Supabase.

Remember that push notifications are implemented for Likes, Comments,
and Follows. public.notifications INSERT events drive the
send-push-notification Edge Function through a Database Webhook; do not
add a parallel client-side push event model. Like / Comment taps route
to the published List and Follow taps route to the actor's public
profile.

Remember that the Database Webhook uses the dedicated named secret
push_notification_webhook and the Edge Function requires auth:
"secret". Never store or document the secret
key value.

Remember that legitimate relikes and refollows should generate new
notifications. notifications_unique_like_idx and
notifications_unique_follow_idx were removed because historical
notification rows must not permanently suppress later actions. Do not
recreate those indexes without intentionally redesigning notification
event semantics.

Remember that RAWG has been removed from the active application. Video
game search now uses IGDB internally through the video-game-search
Supabase Edge Function. Application-facing Video Games code uses generic
naming, while IGDB-specific terminology remains inside the provider
integration. The Edge Function accepts the app's publishable key so
signed-out onboarding search is supported.

Remember that Songs, Albums, and Artists are active application
categories backed by Apple Music through the authenticated
apple-music-search Supabase Edge Function, with Apple Music credentials
stored only server-side.

Remember that Podcasts is also an active application category.
providers/podcasts.ts uses Apple's public iTunes Search / Lookup endpoints
and Apple Podcasts chart feed for search, suggestions, show links, and
episode-preview lookup.

Remember that Top3Item supports previewUrl for Apple Music items and
Apple podcast identifiers / Apple Podcasts URLs for podcast items. Shared
audio preview playback is owned by AudioPreviewProvider /
context/audio-preview-context.tsx.

Remember that Search, RankedItemCard, Top3Card, Overall ranking rows in
Category Feed, and Community / Overall Top3 ranking rows use the shared
preview controller; do not implement separate Expo Audio players in
those surfaces. components/audio-preview-sheet.tsx is the shared Apple
Music / Apple Podcasts preview presentation.

Remember that Movie and TV trailer lookup is owned by
providers/movies-and-tv.ts. Trailer URLs and unavailable results are
cached in memory, and the UI pre-checks availability before displaying
Movie / TV play controls.

Remember that Movie / TV trailer playback is embedded in Top3 through
react-native-webview; do not revert trailer controls to
Linking.openURL() or external YouTube-app playback.

Remember that the refined trailer modal uses a centered 16:9 player on a
black screen and a delayed subtle circular close control positioned
above the player.

Remember that regional YouTube restrictions are a known limitation. Top3
does not currently maintain user country / location information, so
country-specific trailer validation is deferred.

Remember that category artwork sizing is centralized in
constants/category-artwork-rules.ts. Songs, Albums, Artists, and Podcasts
use 64 × 64 square artwork; Movies, Books, TV Shows, and Video Games use
64 × 96 portrait artwork. The shared rules are used by Search,
SearchResultSkeleton, RankedItemCard, Top3Card, and the Overall ranking
presentations.

Remember that Apple Music Song suggestions use genre-specific chart data
for Song topics and trust the selected chart without applying a second
genreNames metadata filter. Songs, Albums, and Artists have also been
tuned toward more evergreen discovery rather than simply mirroring
current popularity.

Remember that Create List intentionally keeps all supported topics
visible even when a matching topic list has already been published.

Remember that V1 prohibited-content filtering is implemented server-side
for comments, display name, username, and bio. content_filter_terms
stores the production hard-block vocabulary and
contains_blocked_content(text) performs normalized whole-term / phrase
matching. Do not replace this with a second client-only filtering
architecture.

Remember that the production hard-block list currently contains 49
deliberately conservative terms / phrases. Ordinary profanity and
context-dependent language are intentionally not automatic hard blocks;
contextual abuse is handled through reporting, blocking, and admin
moderation.

Remember that expected prohibited-content rejection uses the established
Top3-styled ActionSheet experience and preserves entered text for
correction. Do not introduce native Alert.alert() for these moderation
rejections.

Remember that Published Top 3 uses the shared CommentsSheet opened from
the comment icon rather than a separate inline comments section /
composer.

Remember that moderation removal uses moderation_content_removals as a
user-scoped Realtime event source. Authenticated users may select only
their own removal-event rows. Top3Provider uses INSERT payloads to evict
the affected creator collection / post from local state without a full
collections reload.

Remember that the V1 Feed currently retrieves the complete
published-post dataset and builds followed-user / Taste Match
personalization client-side. This is accepted for initial launch only
and is not the intended large-scale architecture.

Remember that the planned post-launch Feed architecture is
cursor-paginated and server-generated. The client should eventually
request small pages of ready-to-render Feed entries rather than download
the global published-post dataset. Taste Match candidate generation must
also become bounded / server-side at scale.

Remember that collections_published_feed_idx has already been added to
support published, non-removed Feed retrieval. Do not recreate the index
unnecessarily.

Remember that scalability is a standing architecture requirement. Flag
new patterns that depend on unbounded global reads, client-side
processing of global datasets, global Realtime fan-out, or repeated
view-time external API hydration before extending them.

Remember that active application light / dark mode is semantic rather
than screen-specific. AppText owns shared text roles and useAppColors()
owns application colours. Do not reintroduce legacy global COLORS or
duplicated hard-coded text colours on migrated surfaces.

Remember that Book, Trailer, and Audio preview sheets intentionally use
the opposite visual theme from the application through
usePreviewSheetColors(). Do not "correct" them to match the surrounding
app theme.

Remember that onboarding categories come directly from TOP3_CATEGORIES
and are alphabetized automatically. Do not reintroduce a separate manual
onboarding category-order list.

Remember that Discover category and genre cards, including search
results, use DiscoverListCard. Do not create a separate search-result
card style unless the product intentionally introduces a different
component.

Remember that list titles are generated centrally by
utils/build-collection-title.ts and topic-specific titles use Top 3
Category • Topic. The helper retains its existing implementation
filename.

Remember that search routing is centralized in providers/search.ts, and
the Search screen uses the shared delayed provider-search architecture.
Keep provider-specific ranking and fallback logic inside the individual
provider implementations.

Remember that "Lists" is the preferred user-facing term. Do not rename
internal collection types, database structures, helpers, or files solely
for terminology consistency unless that architectural migration is
intentionally planned.

Remember that the signed-out onboarding flow can create a first list
before account creation. OnboardingCollectionProvider preserves that
list, authentication intent, and pending-publish state through
authentication.

Remember that email confirmation returns through
app/(auth)/auth-callback.tsx and app/index.tsx completes any pending
onboarding publish before routing to onboarding-published.

Remember that Email Sign In includes a complete forgot-password flow.
app/(auth)/forgot-password.tsx requests the Supabase reset email and
offers Open Email App; app/(auth)/reset-password.tsx establishes the
recovery session and updates the password. Expected same-password
validation is shown as a friendly alert rather than a development error.

Remember that Sign in with Apple now has a server-side account-lifecycle
path. services/auth-service.ts sends Apple's authorization code to the
apple-auth-token Edge Function after successful Apple sign-in. The
function exchanges it for an Apple refresh token and stores that token
in apple_auth_tokens. Do not move Apple private-key or client-secret
generation into the mobile application.

Remember that delete-account revokes a stored Apple refresh token with
Apple before deleting the Supabase Auth user. If Apple revocation fails,
deletion stops. The temporary apple-auth-revoke-test function and
Settings test UI were removed after successful verification; do not
recreate them as production functionality.

Remember that account deletion is implemented through
lib/supabase/account.ts and the delete-account Supabase Edge Function,
and Settings resets local welcome state after successful deletion.

Remember that sharing uses the native iOS Share Sheet and custom Top3
deep links. Published Lists are shareable from Feed, Profile, Category
Feed, and Published Top 3; Overall rankings are shareable from Category
Feed. Anonymous collection reads are restricted to published,
non-removed rows. collection_shared is tracked only for completed shares
and includes feed, profile, category_feed, published_detail, or overall
source attribution. Universal Links / public web fallback remain
deferred until post-launch; the production domain is top3taste.com.

Do not recommend migrating Following again---it has already been
completed.

Remember that the production iOS app is live and routine development
is on main. The October 21 checkpoint is eca4cda. Android's initial
public release remains pending.

Do not assume that committed development features are deployed to
Production. Use docs/RELEASE_CHECKLIST.md to track all outstanding
backend migrations, compatibility checks, native builds, testing,
and store release requirements.

Remember that normal local and EAS development use the dedicated
Development Supabase and Amplitude environments. The Supabase CLI is
normally linked to Development. Confirm the target explicitly before any
database push, Edge Function deployment, secret change, Auth change,
Storage change, or other backend mutation that could affect Production.

Do not promote the Vault-backed push migration to Production until the
required Production Vault values and Edge Function configuration are in
place.

Remember that the production Top 3 domain is top3taste.com. Email signup
confirmation uses the branded HTTPS bridge at
https://top3taste.com/auth-callback/ and opens the app only after the user
taps Open Top 3.

Remember that Supabase custom SMTP is configured through Resend using the
verified email.top3taste.com sending domain. Branded account-confirmation,
password-reset, and password-changed email templates are part of the V1
production authentication configuration.

Document Purpose

CURRENT_STATE.md provides an accurate snapshot of the application's
current architecture and implementation.

Strategic direction belongs in docs/ROADMAP.md.

Technical direction belongs in docs/TECHNICAL_ROADMAP.md.

Historical milestones belong in docs/CHANGELOG.md.

Production promotion and app-store release readiness belong in
docs/RELEASE_CHECKLIST.md.
