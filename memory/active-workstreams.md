# Active Workstreams

Last updated: 2026-06-06

## Current Phase

The current feature branch is `codex/production-safety-runbooks`.

The current active work is Phase 5 of the Product Polish And Hardening Plan:
backups, restore, and production safety.

The first Phase 5 slice adds production safety guardrails:

- new production backup/restore runbook for the EC2 Docker Compose + RDS stack
- demo seed script refuses `--reset` when `CURRENT_ENVIRONMENT=production`
- demo seed script requires append-only production behavior unless
  `--allow-production-replace` is passed intentionally
- backend version bumped to `0.1.56`

The second Phase 5 slice expands Admin Health:

- backend health now reports email configuration and storage/disk pressure
- Admin Health UI shows Email and Storage cards
- health tests cover email configuration and storage payload details
- API version bumped to `0.1.57`; UI version bumped to `0.0.119`

The third Phase 5 slice tightens campaign deletion safety:

- backend campaign delete now requires both exact campaign name and exact
  campaign year confirmation
- campaign detail danger-zone modal lists all campaign-owned record classes
  from summary counts before enabling permanent delete
- focused backend delete tests cover name/year confirmation behavior
- API version bumped to `0.1.58`; UI version bumped to `0.0.120`

The final Phase 5 slice closes backup/restore documentation:

- production runbook now documents scheduled RDS backup expectations
- restore-drill checklist defines how to validate a backup without touching
  production
- campaign delete runbook language matches the name-plus-year confirmation
- Admin Health guide text covers DB, Celery, LLM/embedding, Qdrant, email, and
  storage checks

Phase 5 is complete pending merge/deploy review.

Follow-up documentation refresh:

- user guide Admin section now includes health-check interpretation, production
  backup/restore expectations, restore-drill guidance, and campaign delete
  safety notes
- Ask Blessing Tree knowledge now answers Admin Health, backup, restore,
  production safety, seed safety, and campaign delete safety questions
- backend Ask route mapping includes Admin Health so related answers can link
  to `/admin/health`

Frontend performance hardening:

- route-level lazy loading now splits campaign, people, sponsor, gift, admin,
  mobile, and report pages out of the initial app chunk
- report PDF/Excel libraries are loaded only when an export button is clicked
- Vite manual chunks isolate React, canvas, QR/scanner, PDF, and Excel vendor
  libraries
- production build no longer emits the large chunk warning; the prior main app
  chunk of roughly 1.8 MB is now split into much smaller route/vendor chunks

Phase 4 mobile receiving hardening is functionally complete on
`codex/mobile-receiving-hardening`, pending only a final phone-width visual QA
pass:

Phase 3 permission cleanup is complete on `codex/permission-cleanup`:

- documented campaign role/capability matrix
- explicit `campaign.communications.send` capability
- sponsor/campaign email send endpoints aligned to that capability
- campaign delete locked to app-admin with strong confirmation
- mobile receive/drop-off QR locked to gift check-in permission
- Gift Operations hides print/tag and receive controls without
  `campaign.gifts.check_in`.
- Gift Operations hides sponsor reminder controls unless the user can manage
  sponsors, matching the reminder API capability.
- Gift Operations and Gift Status report filter receive, wrap, ready, pickup,
  and exception actions by their exact gift workflow capabilities.
- Gift Status report remains printable/exportable for report viewers, but
  mutation controls are hidden unless the user also has the needed gift
  operation capability.
- backend and frontend test suites passed after the final test expectation fix

The first Phase 4 slice hardens mobile receiving:

- mobile Receive and sponsor Drop-Off pages now track busy state per gift to
  avoid repeated receive/undo submissions
- mobile Receive and sponsor Drop-Off pages show a recent receive/undo action
  list so event workers can verify what just changed
- sponsor Drop-Off now gives a clearer error when the QR link is missing
  campaign context and no campaign is selected
- receive/undo buttons have larger touch spacing for event-day use

The second Phase 4 slice hardens scanner error states:

- scanner parsing now distinguishes blank input, missing sponsor drop-off token,
  unsupported QR URLs, and unsupported text
- mobile Scanner shows clearer event-worker messages for unsupported QR codes
  and malformed sponsor drop-off links
- scanner parser tests cover the new bad-code states

The third Phase 4 slice adds rendered mobile Scanner coverage:

- manual unsupported QR URL entry shows the worker-facing unsupported-QR message
- manual sponsor drop-off links missing a token show the secure-token warning
- manual recipient IDs route to mobile Receive with auto-lookup state
- manual sponsor drop-off QR URLs route to the drop-off page with campaign
  context preserved

The follow-on branch `codex/sponsor-dropoff-qr-workflow` has implemented the
sponsor drop-off QR workflow through token revocation and scan-event tracking:

- added hashed sponsor drop-off tokens and migration `V046`
- added authenticated mobile drop-off payload API
- added `/mobile/receive/dropoff/:token`
- added sponsor email merge fields for drop-off URL, QR image, recipient IDs,
  and recipient/gift summary
- updated the demo drop-off reminder template to include the QR image and URL
  fallback
- added focused backend tests for sponsor QR merge fields and payload resolve
- added `/mobile/scan` with a lazy-loaded browser QR decoder
- added a Scan action to mobile Receive
- scanner routing supports sponsor drop-off QR URLs, existing gift label scan
  URLs, and typed recipient IDs
- added focused mobile scanner parser tests
- added `sponsor_dropoff_scan_event` migration/model and scan-event recording
  when authenticated staff open a drop-off QR link
- added sponsor drawer drop-off QR link metadata with active/revoked/expired
  status, scan counts, and last-scan timestamps
- added explicit sponsor drop-off QR revocation with confirmation and sponsor
  audit event recording

Recently completed mobile work:

- `/mobile` lightweight protected shell with Blessing Tree styling.
- phone-only redirect guard with full-site escape hatch.
- mobile Receive by recipient ID, including immediate un-receive for gifts still
  at `RECEIVED`.
- mobile Gift Search cards with recipient/group/sponsor details plus commit,
  release, receive, and undo actions.
- mobile Sponsor Search cards with committed gift summaries.
- mobile Group Search cards with recipient, wishlist, sponsor, and status
  summaries.
- public gift QR scan now shares the mobile scan view/styling while remaining
  outside the authenticated `/mobile` shell.

Recently completed broader platform work:

- Reports export real PDFs and true Excel `.xlsx` workbooks.
- Gift Search has improved query semantics and optional Qdrant-backed semantic
  retrieval for broad/synonym-style searches such as "toys for boys under 8".
- Admin Health checks Qdrant and can generate vector indexes.
- Recipient/wishlist-item mutations enqueue async Valkey/Celery gift reindex
  work.
- Production Docker Compose includes Qdrant and Valkey; Qdrant is internal-only
  on the compose network and uses `restart: unless-stopped`.
- The EC2 production server now runs a self-hosted GitHub Actions runner named
  `prod-blessing-tree-ip-172-31-30-142` with label `prod-blessing-tree`.
- GitHub Actions deploy workflows now build on GitHub-hosted runners, then run
  the EC2 deploy step on `[self-hosted, prod-blessing-tree]` without SSH/scp.
- `/opt/blessing-tree/shared/blessing-tree.env` was cleaned so production uses
  a single Qdrant block with `QDRANT_URL=http://qdrant:6333`.
- The demo campaign seed script now supports safe append-only production seeding
  with `--append --campaign-name ... --campaign-slug ...`.
- Production was seeded with a new active campaign named
  `Blessing Tree Walkthrough Demo 2026` without replacing the existing
  `Blessing Tree 2026 Demo`.

Recent commits pushed to `codex/report-exports`:

- `d30cd61 Add campaign reports and semantic gift search`
- `f71423a Use self-hosted runner for EC2 deploy`
- `0f52875 Preserve shared env ownership during Docker deploy`
- `a81ceec Allow appending demo campaign seed`

## Recently Completed Since The Older May Memory

- Built and deployed Docker/Caddy/EC2/RDS-oriented production setup.
- Added GitHub Actions deployment support.
- Configured production SMTP/SES/Zoho-oriented email settings during deployment
  work.
- Removed normal sign-in Google/Yahoo buttons after deciding they would confuse
  users.
- Added delete-user support for deactivated users.
- Implemented Ask Blessing Tree MVP and subsequent iterations:
  - top-level navigation
  - conversational UI
  - reduced curated prompts
  - clear-chat action
  - thumbs up/down feedback with selected-state color
  - prompt logging/review
  - optional LLM NER
  - optional Qdrant-backed knowledge retrieval
  - field-level help dialog integration
  - knowledge-base/user-guide integration
  - report/query prompts
  - calendar intelligence prompts
- Added campaign calendar intelligence:
  - shared backend read model
  - Campaign Studio Schedule integration
  - Dashboard upcoming calendar widget
  - Ask Blessing Tree date/timing answers
  - documentation updates
- Reworked Campaign Studio AI panel so it behaves like Ask Blessing Tree and
  uses Blessing Tree styling and the dialogue-bubble icon.
- Added operational logging:
  - local file logging configuration
  - deployment/env documentation for log settings
  - Admin Health remains available for runtime checks
- Added Admin Activity Log:
  - durable audit table
  - API/list/detail
  - Admin UI filters/pagination/drawer
  - broad workflow event writers
  - export buttons
  - user-guide documentation
- Added report export infrastructure:
  - shared frontend report export helpers
  - real PDF output
  - true `.xlsx` output
  - report export actions wired to report screens and Activity Log
- Added and iterated the Campaign Flyer Builder.
- Added and iterated the Gift Tag Builder:
  - default seeded template
  - 3x2 default size
  - optional 2x2 size
  - required QR code
  - image/text placement controls
  - batch print quantity
  - blank/manual tags
  - PDF sheet output
- Added password-management changes:
  - 8-character minimum
  - profile password change
  - password visibility affordance
  - forgot-password/reset flow
  - keep-signed-in support
- Expanded sponsor communications:
  - send campaign templates from sponsor drawer
  - gift merge fields/lists
  - direct sponsor send history
  - first-class communication recipient concepts
  - schedule/send-now support
- Improved People/Intake:
  - clearer create button labels
  - generated child names
  - add gifts after adding child/adult
  - add another child/adult flow
  - organization type admin screen
  - family under organization support
  - organization type served category including families
  - updated seeded organization types
- Improved Admin User Management:
  - screen-level access toggle grid
  - campaign access accordions
  - active campaign badges
  - single drawer save action
  - row-click drawer behavior
- Updated Ask Blessing Tree knowledge for:
  - organization types
  - family-in-organization behavior
  - communication sending/scheduling
  - gift tag builder
  - flyer builder
  - Activity Log
  - report exports
  - calendar intelligence
- Added Qdrant-backed semantic gift search:
  - gift search parser improvements for age phrases such as `8 and under`
  - semantic candidate retrieval with SQL/campaign authorization remaining
    authoritative
  - async Valkey/Celery reindex on recipient/gift changes
  - Admin Health Qdrant status and index-generation controls
- Added Docker production Qdrant service and hardened production env:
  - `QDRANT_URL=http://qdrant:6333` inside containers
  - Qdrant internal-only rather than host-published on port `6333`
  - `restart: unless-stopped` for self-healing container restarts
- Added self-hosted GitHub Actions deployment on the Blessing Tree EC2 host:
  - dedicated `github-runner` user
  - runner service active under systemd
  - Docker access and limited passwordless sudo for deploy operations
  - deploy workflows split into GitHub-hosted build and EC2-local deploy
- Added production-safe seed append flow and created production walkthrough
  campaign:
  - `Blessing Tree Walkthrough Demo 2026`
  - slug `blessing-tree-walkthrough-demo-2026`
  - 104 groups, 319 recipients, 319 wishlists, 896 items, 92 sponsorships,
    90 commitments

## Immediate Next Steps

1. Complete and push `codex/mobile-operator-mode`, then merge after review.
2. Merge `codex/report-exports` if it has not already been merged so `main`
   gets the self-hosted runner workflow changes and seed append support.
3. Smoke-test production after the self-hosted deploy:
   - one report PDF export
   - one report Excel export
   - one Activity Log export
   - Gift Search semantic queries after generating the gift index
4. Use Admin Health to generate Qdrant indexes for the production walkthrough
   campaign after seeding/deploying.
5. Reuse this deployment pattern for QueryForge later:
   - app-local self-hosted runner on the production EC2 host
   - build on GitHub-hosted runners
   - deploy/migrate on the self-hosted runner inside AWS
   - Qdrant/Valkey internal compose services with app containers using service
     DNS names instead of localhost
6. Continue product hardening after exports:
   - operational monitoring/log review path
   - bundle-size/performance cleanup
   - more report coverage as users discover needs
   - Ask Blessing Tree prompt tuning from real usage

## Blockers Or Ambiguities

- No current blocker is known for the report/export/deploy branch.
- User controls local app/Celery processes; avoid starting/stopping them unless
  explicitly asked.
- Qdrant should default enabled only when its environment variables and service
  are available; deterministic Ask behavior must continue without it.
- The production self-hosted runner is powerful because it can run commands on
  the EC2 host. Keep it repo-scoped, label-scoped, and protected by the
  GitHub `production` environment approval flow.

## Directory Age and Gender (2026-11-21)

- Branch `codex/directory-age-gender` adds existing recipient gender after age
  in the directory group-member Details column (`8, Female`).
- Missing gender is omitted; month units, room details, empty fallback, and
  existing table sorting/filtering/responsive markup are preserved.
- API already serializes and maps gender; no API/schema change was needed.
- Added display edge-case coverage and updated the directory integration assertion.
- Footer version test now follows the configured app version rather than a stale literal.
- Deployed commit `f3ff821` through Docker workflow run `44929514810`
  successfully on 2026-11-21, preserving the previously deployed `5482733` base.
- Verification: all 160 frontend tests passed, production build passed, lint
  completed with one pre-existing GiftPoolPage hook warning. Diff review found
  no sorting/filtering/CSS changes. Live desktop and 390x844 phone-width checks
  confirmed age/gender rendering, missing-gender age-only fallback, group search,
  sorting controls, and horizontal table scrolling. Browser viewport restored.
  Live versions: frontend 0.0.128, backend 0.1.71.

## Sponsor Gift List Age and Readability (2026-11-21)

- Branch `codex/sponsor-gift-list-age-formatting` groups sponsor gift-list merge
  fields by recipient with separate headings, optional age/gender, gift bullets,
  size/status/quantity, and blank lines between recipients. Existing recipient
  privacy labels and sponsor-scoped selection remain authoritative.
- Ages come from recipient age/age_unit, including month units and age zero.
- Email renderer and template builder preserve multi-line heading content at
  body size; sample gift lists now show multiple recipients and demographics.
- Review checked escaping, anonymous recipients with matching labels, interleaved
  gifts, missing age, preview/send consistency, and unchanged sponsor scoping.
- Verification: backend suite 269 passed; frontend suite 161 passed; frontend
  build passed. Changed backend files pass lint; full backend lint still reports
  four pre-existing errors in health/calendar/semantic-search/gift serializers.
  Frontend lint has the existing GiftPoolPage hook warning.
- Merged in PR #35 and deployed via workflow 44931405208 as `34d8f08`.
  Sponsor drawer preview verified ages and separated sections for three people;
  the subsequent campaign-send issue below was not covered by that UI check.

## Campaign Studio Gift Merge Fix (2026-11-21)

- A received confirmation email contained literal `{{gift.items_list}}`.
- The campaign send path used only recipient identity merge fields, unlike the
  sponsor drawer preview/send path. It now builds gift context per sponsor
  before creating send history or sending any email.
- Gift templates with non-sponsor targets are rejected with guidance to select
  sponsors or use the template builder Send Test. No arbitrary sponsor data is
  inferred from a manual email address. Unknown gift fields are also blocked.
- Regression tests exercise actual campaign audience and selected-sponsor sends
  with mocked mail delivery, checking age, privacy labels, and sponsor isolation,
  plus rejection of manual sends before delivery/history creation.
- Verification: 271 backend tests and 161 frontend tests passed; changed backend
  files pass lint. Review confirmed preflight occurs before delivery/history and
  preserves recipient identity fields and sponsor isolation.

## Sponsor Available Gift Search (2026-11-24)

- Branch `codex/sponsor-available-gift-search` makes sponsor drawer gift search
  request `available_only=true`. Server filtering occurs before result limiting
  and excludes non-OPEN, sponsored, reserved, and fully fulfilled gifts.
- Quantity checks include both direct fulfilled count and summed inventory
  fulfillment rows. Other staff gift searches keep their default scope.
- Review confirmed campaign scoping, semantic ranking, and post-commit refresh
  use the same availability restriction. Backend gift tests: 32 passed.
- Local implementation; deployment pending.
- Frontend search API tests (3) and production build passed. Other frontend
  tests passed in the full run; an initially reused Response in the new test
  mock was corrected and the affected tests rerun. Frontend lint retains the
  existing GiftPoolPage hook warning. Changed backend files pass lint.

## Gift Search Sorting and Availability (2026-11-24)

- Continued on `codex/sponsor-available-gift-search`: Gift Search now has sortable
  headers, a Sort by selector for composite-cell fields, direction control, and
  All/Available/Unavailable buttons. Default ordering remains recipient ID.
- Filtering and sorting apply before client pagination to the current fetched
  search results; exports use the same filtered/sorted rows. Count shows visible
  versus fetched result totals. Sponsor drawer remains available-only.
- Review checked natural ID order, numeric quantities/costs, months versus years,
  missing values last in either direction, no source-array mutation, and page reset.
- Added rendered-page tests for header direction, availability filtering, and
  resetting page two to page one after narrowing results.
- Verification: full frontend suite passed (166 tests), followed by the final
  sort-model check (4 tests) after adding displayed-gender ordering coverage.
  Production build passed; lint has no errors and the existing GiftPoolPage warning.
  Changes remain local, pending merge/deployment with the sponsor search update.

### AI email template drafting — local implementation

Branch `codex/ai-email-template-drafts`: Draft with AI dialog, prompt/tone, subject and Heading/Text block preview, retry/cancel, replace/append to editor only. Existing admin LLM configuration; campaign.admin endpoint validates generated fields and block types. Versions UI 0.0.132/API 0.1.75. Merged in PR #38 and deployed. Live verification caught a missing JSON request header; follow-up adds the header and a real fetch-boundary regression test. UI 0.0.133/API 0.1.76. Live generation, preview, replace, append, cancel and unsaved-draft discard verified successfully. No emails sent or templates saved.

### Sponsor Directory recipient details

Merged feature branches cleaned locally and remotely. Branch `codex/sponsor-recipient-details` adds Details after Recipient in expanded sponsor gift tables and exports. Staff sponsored-item response now includes age/age unit/gender; public payload remains unchanged. UI 0.0.134/API 0.1.77. Implementation pending merge/deployment.

### Gift Search availability before result limit

Live mismatch reproduced: Available showed 1 of the first 100 fetched gifts while Gift Status counted 21 campaign-wide needs. Branch `codex/gift-search-availability-before-limit` sends availability to the API and applies available/unavailable filtering before the server result limit. Existing sponsor available_only behavior remains supported. UI 0.0.135/API 0.1.78. Local fix pending merge/deployment.

### Gift Status sponsor contact links (2026-12-15)

Branch `codex/gift-status-sponsor-links`: sponsor names on Gift Status link to `/campaigns/:campaignId/sponsors/directory?sponsor=:sponsorId` and open the existing sponsor drawer for contact details and communication history. Sponsor-view permission gates links; missing IDs receive a notice. Gift detail controls remain separate keyboard-accessible buttons. UI 0.0.139/API 0.1.81. Local implementation pending merge/deployment.

Sponsor-link verification: full frontend suite passed (196 tests), then all six focused navigation/access/loading/unsponsored tests passed after adding the final case. Production build passed; lint has no errors and the existing GiftPoolPage warning. Review checked campaign scope, close behavior, keyboard controls, and unchanged responsive grid breakpoints.
