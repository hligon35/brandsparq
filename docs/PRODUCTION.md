# BrandSparQ production runbook

Production host: `https://brandsparq.getsparqd.com`

## Information layout review

The plain-text UI audit was checked against all 27 routes on main and the existing
analytics preview. Most of the identified sections still used combined data lines or
long guidance blocks. This pass adds shared information components and applies them
across the affected screens, while preserving captions, forms and necessary brief labels.

| Area | Updated presentation |
| --- | --- |
| System Health | Separate sync-period/processed/failed values; incident and provider notices; visible failed-check explanations; expandable successful-check details, verification evidence and pilot guidance; labeled queue/webhook data. |
| Analytics | Separate account metrics, freshness and period values; visible error notices; expandable retained-measurement explanations and provider limitations. |
| Generation/Create | Accessible progress indicators and separate totals/failure counts; unknown or zero-total progress remains indeterminate. |
| Campaigns/reviewers/access | Separate counts, recipients and delivery states; expandable campaign rules; visible per-item failure notices and ownership safeguards. |
| Social/notifications | Separate expiry/check/delivery metadata; visible provider errors; expandable import and selection instructions. |
| Post review/public review/publishing | Visible artwork and account blockers; expandable scoring rationale; labeled schedule/time-zone details. |
| Home/clients/calendar/paused/invitations | Labeled context and dates; expandable client voice; visible archived-client and invited-account warnings. |
| Profile/settings/Brand Brain | Grouped logo metadata, email-change help and removal warning; proper button controls for the no-response policy, with existing role restrictions. |

Shared disclosures retain their children and only hide read-only guidance; form values
and drafts are not reset by toggling help. Blocking artwork/readiness failures, failed
health checks and destructive-action warnings remain visible in their relevant sections.
Information values wrap at narrow widths, and progress/expanded/alert states have native
accessibility semantics. Unavailable measurements remain distinct from a measured zero.
SQLite timestamps display as UTC-based instants, then use the requested display time zone.

This is a UI-only pass: no additional migration, native dependency, backend permission
or publishing rule was introduced. The preview still includes the prior platform-analytics
release, so its existing `0034_platform_analytics.sql` migration and Worker/web deployment
remain prerequisites if they have not yet been deployed. Publish the matching preview OTA
after deploying the matching web bundle. No production deployment was performed here.

Unit coverage checks unknown/zero progress, retained values and time-zone formatting;
the native bare-text regression scan includes the new containers. Browser scenarios cover
phone-width progress, preserving a campaign draft while toggling help, visible artwork
blockers and the updated metadata layout. Browser execution could not be certified here:
the system Chromium launcher has no browser binary, and Playwright's browser download
was denied with HTTP 403. Run the browser cases and installed iOS/Android acceptance
before treating the visual layout as device-verified.

## Platform account analytics

Apply `0034_platform_analytics.sql` before deploying the updated Worker/web app, then
publish the matching mobile OTA. There are no new native dependencies. These changes
are on `preview/mobile-stability-pass-1`, recreated after the previous branch was merged.

Analytics defaults to **Platform accounts**. Select a client and/or connected account,
choose 7/30/90 days and tap **Sync analytics**. The **BrandSparQ posts** option retains
the existing app-published-post report. The overview/sync endpoints accept
`scope=platform|brandsparq`; the default is platform. Old durable jobs keep the
brandsparq scope. Provider content lives in separate reporting tables and never enters
approval, scheduling, generation or publishing queues. Matched provider IDs identify
app-originated content without duplicating it in platform totals.

Account summaries are requested even with no local published posts. Durable jobs first
capture account insights, then paginate eligible platform content, with claim and
connection-revision checks. Pages reconstruct provider URLs from opaque cursors; provider
next URLs are never followed. Each content discovery is bounded to 50 pages. Incomplete
or capped discovery is marked partial and retains unseen cached rows. A fully completed
discovery removes reporting rows no longer returned for that account/range. Cron rotates
7/30/90-day summaries per account, refreshing the least recently attempted range according
to the workspace refresh interval. Failed attempts do not monopolize cron processing.

| Provider | Reporting implemented |
| --- | --- |
| Facebook Pages | Follower snapshot, available daily Page views/engagement/reach, Page posts including external posts, available per-post insights and engagement counters. |
| Instagram professional accounts | Follower snapshot, available period insights in intervals of at most 30 days, daily reach, media discovery and available per-media insights/counters. |
| X | Follower snapshot, recent authorized timeline and returned lifetime public counters, subject to API tier/history limits. Account-wide period views/reach remain unavailable. |
| TikTok | Follower snapshot through user.info.stats, paginated public videos and lifetime counters through Display API. Account-wide period views/reach remain unavailable. |
| LinkedIn organizations | Period organization share statistics, organization post discovery and available per-post share statistics. Follower totals remain unavailable in this adapter. |
| LinkedIn members | Explicit unsupported-account message; this integration does not provide member analytics. |

Account period insights, current follower snapshots and lifetime content counters are
labelled separately. Views are not relabelled as impressions. Unique reach is not added
across days, accounts or disjoint Instagram intervals. Facebook reach remains daily;
Instagram unique period reach is unavailable when the selected range requires multiple
30-day intervals. Daily data can lag or have gaps. Content discovery includes the content
eligible for each API, rather than a guarantee of all historical posts, expired stories,
private content or Ads Manager campaign/spend data.

Permission, token, rate-limit, unsupported-metric and content-insight failures appear on
the account card and in sync health. They do not manufacture zero measurements or report
an empty successful sync. Previous complete measurements survive failed refreshes. A
stale account snapshot shows its measured date/period; snapshots for a different reporting
period are excluded from current-period headline totals. Missing metrics display —, while
a provider-measured zero displays 0. Prior complete content counters are also retained
when insight access fails; errors explain that the refresh is incomplete.

The fallback Meta OAuth scope request now includes `read_insights` and
`instagram_manage_insights`, alongside the existing Page/Instagram permissions. If using
`META_LOGIN_CONFIG_ID`, update the permissions in that Facebook Login for Business
configuration as well. Configure the required Meta app review/access and account roles,
then reconnect the accounts to obtain newly granted permissions. TikTok follower statistics
require `user.info.stats`; video listing requires `video.list`. Existing keys and publishing
permissions alone do not grant analytics access. No live app-console permissions have been
changed by this implementation.

Validation covers provider fixtures, external content with zero app posts, deduplication,
pagination, deletion reconciliation, client isolation, stale claims, reconnects, missing
permissions, range semantics and retained measurements. Provider fixtures cannot certify
live API availability. After permission setup, verify a real Facebook and Instagram sync
against the native platform dashboards, including an externally published post. Browser
and installed-device acceptance remain required before production release.

## Mobile functionality final pass

This pass remains on `preview/mobile-stability-pass-1`. It adds no migration beyond
`0033_push_cleanup.sql` from pass 1, and no new native dependency. Apply outstanding
migrations and deploy the matching Worker/web app before publishing the preview OTA.
Do not treat a preview push or successful export as production/device acceptance.

Review, notifications, generation, paused content and the compact calendar agenda now
render rows with a single virtualized vertical list. Search and bulk selection remain
outside recycled rows. Notifications/generation searches wait briefly for typing to pause;
loaded history pages are rebuilt from current server membership on refresh. Generation
metadata with invalid legacy JSON no longer crashes the row renderer.

Screen refreshes follow navigation focus and native AppState. Timed refreshes stop while
hidden or backgrounded; return/foreground triggers a fresh load. A refresh controller
serializes its requests, coalesces repeated refresh taps and invalidates stale results.
Generation and analytics request polling data only while there are unfinished jobs.
Inbox counts, session capability refresh and pending push cleanup also pause their timers
in the background. In-flight HTTP work can still finish, but invalidated refresh results
are ignored. Dirty/pending editor drafts are preserved; inputs changed during a refresh
are not replaced by its response. RGB controls use measured track widths, continuous drag
and accessibility increment/decrement actions.

A root React render boundary offers **Try again** after a caught render failure. Native
ErrorUtils reporting preserves the framework's original handler. Authenticated runtime
reports queue on the device (at most 10, retained at most seven days) and retry on active
launch/foreground and once per minute while active. Entries only upload using their
original signed-in account. The authenticated `/v1/client-diagnostics` endpoint accepts
at most ten submissions per user/hour and deduplicates matching unresolved error types
for 30 minutes into **System Health → system events**, category `mobile`.

Reports contain an allowlisted error code, render/runtime source, fatal flag, platform,
app version, OTA update UUID (or embedded) and up to eight bundle line/column coordinates.
Raw messages, function/component names, stack strings, paths, URLs, captions, images and
credentials are excluded on both the client and Worker. No source map upload or external
reporting service is configured. Reporting is best effort: errors before sign-in, abrupt
termination before a queue write, native process crashes and out-of-memory exits still
require device/Xcode/Android logs. A render-boundary retry remounts the workspace and
recovers successfully persisted drafts; it cannot recover unwritten edits.

Validation for this pass: app/Worker TypeScript, lint/format, schema check, iOS/Android/web
exports and Worker dry-run packaging passed. Eleven new controller/geometry/diagnostic
security tests passed. The full suite reported 425 passing and two existing failures
because dependency dispositions are expired (`GHSA-mrhx-c7xc-m3w5` and the toolchain review).
The reviews were not extended or bypassed. New browser cases parse across three profiles;
browser execution and native acceptance remain unverified in this environment. Maestro
and a booted emulator/simulator are required for `npm run test:mobile`.

Before releasing the OTA, run the expanded isolated Maestro workspace flow on both native
platforms, plus these device checks:

| Check | Acceptance |
| --- | --- |
| Review editing | Artwork visible; edit/save caption; refresh and reopen retain saved copy. |
| Draft interruption | Edit caption/Brand Brain/campaign/Settings; background and restart; recover local draft; changed server baseline requires explicit restore/discard. |
| Navigation | Dirty Create/editor: each bottom tab and back action offers Keep editing/Discard; Keep editing retains the route. |
| Background recovery | Background during generation, return after completion; active screen refreshes; repeat offline then reconnect; no late response replaces typed copy. |
| Long lists | Scroll review, notifications, paused jobs, generation and calendar beyond the initial viewport; selection persists and Load more remains reachable. |
| Color controls | Drag RGB tracks at narrow/wide widths; reach 0 and 255; VoiceOver/TalkBack increments/decrements channels. |
| Scheduling | Native picker selects an exact hour/minute, shows the client time zone and saves the intended time. |
| AAMWA assets | Upload the real logo on iOS/Android; no app exit; normalized image and up to three extracted colors survive reopening. |
| Push lifecycle | Offline sign-out, app restart, reconnection and account switch do not deliver the old account's notifications once cleanup succeeds. |
| Runtime recovery | Inject a render error in an isolated debug build; Try again recovers; a sanitized mobile system event appears after authenticated reconnect. |

## Mobile editing and recovery pass 2

This builds on mobile stability pass 1 and adds no migration beyond `0033_push_cleanup.sql`.
Deploy the updated Worker/web app before the matching mobile OTA in the target environment.
No additional native dependency or native rebuild is required.

The authenticated Brand Brain, campaign, individual post-copy, and Settings editors retain
device drafts scoped by user, editor type, and entity. Drafts are debounced, flushed when
backgrounding/leaving an editor, and cleared after a confirmed save or explicit discard.
Native drafts use encrypted SecureStore chunks; web drafts use that browser tab's session
storage. An abrupt OS termination before the last write finishes can still lose recent edits.
Storage failures are reported without claiming that changes were saved to the server.

A draft with an unchanged server baseline restores automatically after the authorized editor
loads. If saved fields changed elsewhere, current server fields remain visible and the user
must explicitly restore or discard the recovered draft before editing. Restoring is a local
action; saving still uses the latest loaded revision checks. Read-only editors do not restore
or clear private drafts. Pending writes coalesce rather than queuing every intermediate edit.

Bottom tabs now use the same unsaved-change guard as header actions and guarded links. Keep
editing retains the current route; discard restores the saved form and clears its draft before
leaving. Create also resets its mode, objective, output count and destinations on discard.

Caption saving checkpoints the returned content revision before approval or refresh. If an
approval response is lost, the app checks that the exact revision is already approved before
reporting success; it never automatically submits a second approval. A failed refresh retains
the visible copy. Polling cannot replace edits made after a refresh request began.

Public review links can show a clearly labeled source photo when final artwork is missing.
The source-image route requires a valid, unexpired, unrevoked review token and the asset must
belong to that post's client. It does not become publishable artwork. Preview retry updates
only image fields and preserves unsaved review text; expired review links require a new link.

Device acceptance: restart each authenticated editor with unsaved changes; restore and discard
a draft after a remote update; cancel and confirm bottom-tab navigation; interrupt approval
after caption saving; retry a broken public preview while editing its caption. Browser test
definitions and native exports do not replace installed iOS/Android verification.

## Mobile stability pass 1

Apply `0033_push_cleanup.sql` to the target database, then deploy the Worker/web bundle
before publishing the mobile OTA to that environment. This pass uses existing native
modules and does not require a new native build.

Push registration now prepares a disabled registration and saves a device-scoped cleanup
capability securely before enabling delivery. Sign-out and expired-session cleanup retain
failed revocations and retry on launch, foregrounding, and every minute while active,
including while signed out. Cleanup cannot read account data or disable a newer registration.
Offline cleanup takes effect when the device reconnects and the retry succeeds; local sign-out
does not wait for it. Older registrations are upgraded on an authenticated launch/foreground.
Legacy registrations without a cleanup capability retain account-scoped cleanup for retry
when the original account is available; use Enable push after updating if needed.

Approval, campaign approval, bulk approval, resuming, and creating a publish job require a
final graphic key and an existing R2 object. Source-photo previews are not final artwork.
Missing artwork preserves the copy and selected schedule and produces an actionable error.

New image uploads use a working copy capped at a 2000-pixel longest edge and 8 MB, with one
1200-pixel fallback if needed. PNG uploads retain transparency; HEIC and other formats become
JPEG. The device's selected file is unchanged, but the newly stored upload is the normalized
copy, not a separate full-resolution original. Native creation uploads process one source at
a time. Existing stored assets are unchanged.

Native acceptance still needs an installed iOS and Android app: switch Social Post/Campaign,
open Settings/Notifications/Paused Content, upload a large camera photo and a transparent
logo, attempt approval with missing artwork, and sign out offline then reconnect. Verify that
old push notifications stop and a subsequent account's registration remains enabled.

The individual post screen displays publication copy on mobile and web. Reviewers can edit
awaiting-approval copy; editing scheduled copy also requires calendar management permission.
Saving scheduled copy preserves its date and time, invalidates stale publish jobs, and resets
the prepublish response so the updated copy gets a fresh prepublish decision. Active publishing
and completed posts cannot be edited.

When a generated graphic is missing, the screen displays an authorized, temporary source-photo
preview labeled as such. That preview does not become publishable artwork. This update needs
both a Worker/web deployment and a mobile OTA; it adds no database migration.

## Cloudflare resources

Create or verify:

- Worker: `brandsparq`
- D1: `brandsparq`
- R2: `brandsparq-media`
- Queue: `brandsparq-publish`
- Queue: `brandsparq-generation`
- DLQ: `brandsparq-publish-dlq`
- DLQ: `brandsparq-generation-dlq`
- Custom domain: `brandsparq.getsparqd.com`

Apply every pending migration before deploying the Worker:

```bash
cd cloudflare
npx wrangler d1 migrations apply brandsparq --remote
```

## Worker secrets

Required:

```text
AUTH_PEPPER
AUTH_ALLOWED_EMAILS
SOCIAL_TOKEN_KEY

GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET

RESEND_API_KEY
RESEND_FROM_EMAIL
RESEND_FROM_NAME
REVIEW_NOTIFICATION_EMAIL

OPENAI_API_KEY

META_APP_ID
META_APP_SECRET
META_WEBHOOK_VERIFY_TOKEN

LINKEDIN_CLIENT_ID
LINKEDIN_CLIENT_SECRET

TIKTOK_CLIENT_KEY
TIKTOK_CLIENT_SECRET

X_CLIENT_ID
X_CLIENT_SECRET
```

Use a different long random value for `SOCIAL_TOKEN_KEY` than `AUTH_PEPPER`.

### Meta Facebook Login for Business

Set `META_LOGIN_CONFIG_ID` on the Worker to the Configuration ID from
**Facebook Login for Business → Configurations**. This is a server variable;
do not put it in Expo's public environment. It can be stored as a Worker text
variable or secret. The App ID and App Secret must belong to the same Meta app.

When this variable is set, the authorization request sends `config_id` and
requests an authorization code. Permissions come from the Meta configuration,
so the request does not send an overriding `scope` list. Without this variable,
the legacy Facebook Login request continues to use explicit scopes.

The Business Login request also sends `override_default_response_type=true`,
`display=popup`, and `prompt=login`, matching the Meta dashboard's generated
login URL. BrandSparQ generates and persists a fresh security `state` for each
attempt; do not open the dashboard URL containing the literal `<STATE>`
placeholder as a substitute for connecting through the app.

Configure a **User access token** login configuration for the current
Page-discovery flow. Include the permissions needed by enabled features:
`pages_show_list`, `pages_read_engagement`, `instagram_basic`,
`instagram_content_publish`, and `business_management`; include
`pages_manage_posts` when Facebook Page publishing is enabled. The Instagram
professional account must be linked to a Facebook Page accessible to the user.
In development mode, test with an accepted app-role user and permitted assets.

After deploying the updated Worker and setting the variable, start a fresh
connection attempt. No native app rebuild or database migration is needed for
this server-only change. A successful real provider login still needs to be
verified separately from automated tests.

## OAuth callback URLs

Google:

```text
https://brandsparq.getsparqd.com/v1/auth/google/callback
```

Meta:

```text
https://brandsparq.getsparqd.com/v1/social/meta/callback
```

LinkedIn:

```text
https://brandsparq.getsparqd.com/v1/social/linkedin/callback
```

TikTok:

```text
https://brandsparq.getsparqd.com/v1/social/tiktok/callback
```

X:

```text
https://brandsparq.getsparqd.com/v1/social/x/callback
```

The corresponding production URLs are already configured in `wrangler.toml`.

## Social publishing behavior

Connected credentials are encrypted before storage in D1 using AES-GCM and `SOCIAL_TOKEN_KEY`.

Posts must have a connected social account assigned before approval/publishing.

Publishing runs through the Cloudflare queue with idempotency protection and up to three provider attempts. Permanent failures move the post to `failed` and generate an owner notification.

Supported publishing adapters:

- Instagram image publishing through Meta
- Facebook Page photo publishing through Meta
- LinkedIn member image posts
- LinkedIn organization image posts when approved organization scopes are configured
- TikTok photo direct posting with provider-status polling
- X image posts

BrandSparQ now distinguishes provider acceptance from confirmed publication. TikTok posts remain in `provider_processing` until the provider confirms completion.

Connected social accounts are health-checked periodically and can also be verified manually from Social Connections.

Meta webhook endpoint:

```text
https://brandsparq.getsparqd.com/v1/social/webhooks/meta
```

Configure the same `META_WEBHOOK_VERIFY_TOKEN` in Meta and the Worker. POST events are validated with Meta's `x-hub-signature-256` signature before storage.

Optional LinkedIn organization publishing requires app approval for organization scopes. Set only scopes your LinkedIn app has actually been granted, for example:

```text
LINKEDIN_ORGANIZATION_SCOPES=w_organization_social r_organization_social
```

Provider app permissions/review requirements still apply. BrandSparQ cannot bypass provider approval or account eligibility requirements.

## Notifications

BrandSparQ delivers:

- review emails
- pre-publish email alerts
- Expo push alerts to registered native devices
- in-app notification records
- publish-success alerts
- publish-failure alerts

For native push, install dependencies after pulling:

```bash
npx expo install expo-notifications expo-constants
```

Then link the app to an EAS project so `projectId` is available.

## Scheduling

Workspace settings control:

- timezone
- minimum spacing
- maximum daily posts
- blackout windows
- pre-publish alert timing
- no-response policy
- analytics refresh cadence

Choose a specific date and time with the time picker on each post’s Reschedule screen. A valid requested time is preserved; there is no preferred-window restriction. Approval still accepts the AI-proposed time, and real conflicts (blackouts, allowed weekdays, spacing, daily caps, campaign dates, or past times) move to the next valid slot with an adjustment notice.

Preferred posting windows are retired from Settings and the settings API. Legacy values in workspace/client storage are ignored, and older app payloads cannot reactivate the feature. No migration is required for this change.

No-response policies:

- `auto_publish`
- `hold`
- `skip`

## Analytics

Analytics sync runs automatically according to `analytics_refresh_hours` and can also be started manually from the Analytics screen.

Metrics are stored as snapshots in `post_metrics`, preserving historical measurements rather than overwriting previous results.

## Deployment

From the repository root:

```bash
npm ci
npm ci --prefix cloudflare
npx playwright install --with-deps chromium webkit
cd cloudflare
npx wrangler d1 migrations apply brandsparq --remote
cd ..
npm run deploy:production
npm run smoke:production
```

### Deploy fixes with publishing held

`npm run deploy:production` (also `npm run deploy`) deploys the Worker and web assets
with publishing disabled. It requires a clean checkout, the full `validate` suite,
a dependency audit with no unresolved advisories, all migrations applied, workspace
no-response policy `hold`, pilot mode `hold`, and no unresolved publishing outcomes.
The remote preflight runs before validation and again immediately before upload.
The checkout must still match the validated commit after that final preflight.

This path does **not** require `BRANDSPARQ_RELEASE_EVIDENCE` or hosted CI. It does
not mark any acceptance gate passed. OAuth connections, client setup, uploads and
other application testing remain available. The Worker refuses pilot activation,
new invitations and provider publishing, including queued claims, even if database
pilot settings are changed out of hold. Existing provider outcomes still require
reconciliation; a held deployment cannot undo an already sent provider request.

### Deploy an accepted release, then activate a pilot

After completing the physical-device, provider, restore and other acceptance
requirements in [PHASE_FOUR_RELEASE_ACCEPTANCE.md](PHASE_FOUR_RELEASE_ACCEPTANCE.md),
use the **same clean source commit**:

```powershell
$env:BRANDSPARQ_RELEASE_EVIDENCE = "$PWD\release-evidence\accepted.json"
npm run release:verify
npm run deploy:production:accepted
npm run smoke:production
```

The accepted command additionally verifies the private version 2 report and actual
successful hosted CI for the exact commit, plus the release dependency disposition.
It retains the same validation and production preflights. It still does not activate
publishing: use `pilot:plan` and the owner controls in System Health to configure an
accepted destination, expiry and supervision. The deployed acceptance stamp must
match `RELEASE_COMMIT`; held or unstamped production builds cannot activate pilots.
A later held deployment removes activation eligibility, even for the same commit.

`release:status` describes **live acceptance**, not whether code can be deployed
with publishing held. Its blocked result is expected while operational acceptance
is incomplete. Do not edit an old report merely to replace its commit hash.

Neither command migrates the database, changes hold settings or certifies device
acceptance. Administrative direct Wrangler/D1 access remains outside these guards.

## Production verification

Verify:

1. `/health` responds successfully.
2. Google sign-in completes.
3. Brand Brain saves and reloads.
4. A source image uploads to R2.
5. AI generation creates a campaign and review posts.
6. Review email opens a valid review link.
7. Approval adds the post to Calendar.
8. A social account can be connected and assigned.
9. Test notification delivers.
10. Publish Now creates a provider post and asynchronous providers reach confirmed `published` status.
11. Analytics sync stores a metric snapshot.
12. A failed provider request produces a readable failure notification.
13. Owner can open More → System Health and readiness is healthy.
14. Owner can open More → Access management.
15. A non-owner account can access only explicitly assigned clients.

## Production operations

Sprint 7 adds owner-only System Health and Access Management workspaces.

The one-minute cron recovers stale publishing, generation, and graphic work and cleans expired authentication/review/media tokens. Operational incidents are persisted in D1.

Only owners have implicit access to all clients. Every non-owner role requires an explicit row in `user_client_access`.

The public `/health` endpoint intentionally returns only minimal dependency state. Detailed diagnostics are authenticated and owner-only.


## Client and Brand Brain production data

BrandSparQ now uses live API data only. Client setup includes:
- client name and timezone
- active/archive lifecycle
- expanded Brand Brain fields
- primary and alternate logos
- approved reference images

The canonical schema is the ordered migration set in `cloudflare/migrations/`; the obsolete standalone `schema.sql` file was removed.


## Launch certification

After the latest migrations and deployment, sign in as an owner and open **More → System Health → Run launch check**. A `blocked` result is a release blocker. Review all warnings before launch.

See `docs/SPRINT8.md` for the complete launch-certification and manual acceptance process.

## Workflow safety update

Apply migration `0017_workflow_safety.sql` before publishing the updated Worker and Expo app together. See [workflow safety](WORKFLOW_SAFETY.md) for notification retry behavior, archive safeguards and the manual hold for ambiguous provider outcomes.

## Workspace experience update

Apply migration `0018_workspace_experience.sql` before deploying the Phase 2 Worker and app together. See [workspace experience](WORKSPACE_EXPERIENCE.md) for invitation lifecycle, client role overrides, review delivery and recovery behavior, plus the remaining native and live-provider acceptance steps.

## Cloudflare Workers Builds configuration

Use the repository root (`/`) as the root directory, `npm run build:cloudflare && npx playwright install --with-deps chromium webkit` as the build command and `npm run deploy` as the deploy command. The root deploy alias forwards to the guarded `deploy:production` script, including optional command arguments. The production script resolves `cloudflare/wrangler.toml` explicitly and builds the assets with the production API origin.

A successful Expo export only creates `dist`; it does not deploy the Worker. A failed deploy leaves the previous Worker version serving the custom domain, even if its variables have been edited. Inspect the deployment result, not just the build result.

Cloudflare Git Builds can use the default **held** deployment without a private
acceptance report. Provision Cloudflare credentials and install both root and
`cloudflare` dependencies, plus the Chromium/WebKit browsers and system libraries
required by `validate`, in the build environment. The deploy command runs validation
and the production database preflight; a successful web export alone is insufficient.
Set the build command to install prerequisites as needed for your runner, for example
`npm run build:cloudflare && npx playwright install --with-deps chromium webkit`.
The deploy script itself builds production assets during validation.

The Worker install checks peer dependencies explicitly. Wrangler 4.151.3 requires
Workers types v5. Its Undici security override is declared at package scope so
clean installs resolve the same patched version under npm 10 and npm 11. Do not
work around a lockfile failure with `--force` or by installing an unpatched Undici.

Keep the Git Build deploy command `npm run deploy`. Perform accepted deployments
through the separate operator command above with privately provisioned evidence;
never put the report or owner credentials into the public repository. Each later
Git Build returns the application to a held deployment, so pause automatic builds
while an accepted supervised pilot is active. The live preflight also rejects a
build while the database pilot mode is supervised.

The production-readiness migration `0017_production_readiness.sql` and workflow-safety migration `0017_workflow_safety.sql` both precede Phase 2 migration 0018. Apply all pending migrations in filename order.

## Smoke checks behind Cloudflare Access

An Access sign-in redirect means the smoke request has not reached the Worker. A successful deployment does not prove application readiness, and an Access HTML response cannot certify the application's session guard.

For automated checks, create a dedicated service token in Cloudflare Zero Trust and authorize that token in the BrandSparQ Access application's **Service Auth** policy. Keep the existing human Google sign-in policy. Use the client ID and secret from that token (not the Google OAuth credentials):

```powershell
git pull origin main
$env:CF_ACCESS_CLIENT_ID = Read-Host "Access service token client ID"
$credential = Get-Credential -UserName "access-service-token" -Message "Enter the Access client secret as the password"
$env:CF_ACCESS_CLIENT_SECRET = $credential.GetNetworkCredential().Password
npm run smoke:production
Remove-Item Env:CF_ACCESS_CLIENT_ID, Env:CF_ACCESS_CLIENT_SECRET
Remove-Variable credential
```

No redeploy is needed for this script-only change. Never commit the credentials. The smoke script does not follow redirects or send an app session, so service credentials remain on the configured origin and `/v1/dashboard` must still reject anonymous application access with a JSON 401. Missing/denied Access credentials remain a failing check, with an explicit gate diagnostic.

Reference: https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/

## Pilot-readiness hardening

Apply `0019_revision_jobs.sql` and `0020_supervised_pilot.sql` before deploying this release. Follow
[PILOT_READINESS.md](PILOT_READINESS.md) for isolated staging, Access routing,
provider acceptance, restoration and native evidence, and supervised pilot gates.
AI revisions now return a durable queued job rather than waiting for AI inside the
request; review screens poll while the post is regenerating. A stale in-flight
publisher is held for provider reconciliation rather than automatically reposted.


### Preflight diagnostics on Windows

`npm run preflight:production` invokes the installed Wrangler JavaScript entry
through Node, with the repository root as its working directory. Migration names,
publishing holds and unfinished publishing are read using three separate
single-line `--command` queries. This avoids multiline shell/shim argument issues.
Each query must return its own successful D1 SELECT rows; SQL-file import
statistics are not accepted as deployment evidence.

If Wrangler fails, the error names the check and includes the original CLI output
or process/timeout error. Do not infer missing migrations or bad authentication
from a generic failure. When holds are absent, preflight shows the actual pilot
mode and workspace no-response policy. All existing migration, hold and
unfinished-publishing requirements remain enforced; these reads change no data.

### Logo uploads and three-color palettes

Apply `0032_brand_tertiary_color.sql` before deploying this Worker and publishing the mobile OTA.
Brand Brain now uses **Brand asset actions** to upload a logo, alternate logo or reference image, or choose the preferred logo. Logo colors are extracted during server-side image validation and saved with the attachment; a separate Brand Brain save is not required for the automatic palette. Up to three distinct opaque colors are retained. Monochrome logos do not receive invented secondary or tertiary colors. Manual color changes still use **Save Brand Brain**.

Re-upload an existing logo once to extract its palette; duplicate uploads reuse the same original asset. PNG transparency is retained. New uploads use normalized working copies as described in Mobile stability pass 1. Native logo previews use authenticated image requests instead of creating full-size base64 copies in JavaScript. Verify the AAMWA logo upload on the installed iOS app after the OTA; browser tests cannot certify a native crash fix.
