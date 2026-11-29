# Blessing Tree API

## Overview

The backend is a Flask application built around:

- Flask app factory in `app/factory.py`
- auth namespace in `app/routes/auth_routes.py`
- SQLAlchemy models in `app/models/`
- MySQL migrations in `db/migration/`
- Celery integration in `app/celery.py`
- Valkey-backed audit logging in `app/factory.py`

## Current Status

- Authentication routes are implemented.
- The broader domain model exists in SQLAlchemy and SQL migration form.
- The initial RBAC foundation now exists as a feature package with campaign role persistence, a capability matrix, an authorization service, and reusable enforcement decorators.
- The first campaign business routes now exist as a feature package with protected list, detail, access, summary, create, and update endpoints.
- Campaign Studio backend support now exists for team assignments, campaign-scoped communication templates/schedules, milestone dates, readiness evaluation, aggregate studio payloads, manual campaign events, unified schedule reads, and clone-from-previous campaign creation support.
- Recipient phase 1 backend refinement now exists, including refined recipient-group, contact, recipient, wishlist, and wishlist-item schema/model support for both household children and nursing-home adults.
- Recipient phases 1 through 7 now exist across the backend and frontend, including refined recipient APIs, the aggregate campaign-aware `people-workspace` payload, recipient-aware communications audiences, and the reporting/cleanup cutover away from older family-oriented assumptions.
- Campaign automation runtime now exists for scheduled communication dispatch, lifecycle transitions, execution logging, worker heartbeat, and readiness health checks.
- Local development mail delivery can now run through a checked-in SMTP sink script so invite emails and scheduled communications can be exercised end to end without external SMTP credentials.
- Admin runtime support now exists for Query Forge-style user invitations, global LLM configuration, runtime health probes, and app feature flags.
- Campaign Studio now also exposes a campaign-scoped active-user directory search endpoint to support assignment creation from the frontend.
- The Team redesign backend now also exposes member, access-role, team, membership, and aggregate Team workspace APIs alongside the older transitional assignment endpoints.
- Dependency manifests now exist as `requirements.txt` and `requirements-dev.txt`.
- Backend build version now lives in `version.json`.

## Entry Point

```bash
python app/main.py
```

App creation happens in `app/factory.py`.

## Installation

Create and activate a virtual environment, then install dependencies.

Runtime only:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Development:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
```

## Environment Bootstrap

Start from the checked-in example file:

```bash
cp .env.example .env
```

Minimum local values to set before the API will boot cleanly:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`
- `VALKEY_ADDRESS`, `VALKEY_PORT`
- `FRONTEND_BASE_URL`

Optional local auth providers:

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- `YAHOO_CLIENT_ID`, `YAHOO_CLIENT_SECRET`, `YAHOO_REDIRECT_URI`

Optional local mail transport tuning:

- `SMTP_SERVER`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`
- `SMTP_USE_TLS`, `SMTP_USE_SSL`
- `DEFAULT_MAIL_SENDER`

The `.env.example` contract now follows the same broad setup conventions as Query Forge for:

- database and pool settings
- JWT and refresh-cookie settings
- Valkey connection settings
- frontend URL and mail-related links

## Demo Campaign Seed

For a repeatable local walkthrough dataset, run:

```bash
PYTHONPATH=. .venv/bin/python scripts/seed_demo_campaign_2026.py
```

By default this refreshes only the seeded `Blessing Tree Demo 2026` campaign
and its deterministic demo sponsors, leaving other local campaigns, users,
settings, audit logs, and operational data in place. Demo login users use
`DemoPass2026!`.

To wipe local operational data before seeding, run:

```bash
PYTHONPATH=. .venv/bin/python scripts/seed_demo_campaign_2026.py --reset --yes
```

To create a separate seeded campaign without replacing an existing demo
campaign, use `--append` with a unique name and slug:

```bash
PYTHONPATH=. .venv/bin/python scripts/seed_demo_campaign_2026.py \
  --append \
  --campaign-name "Blessing Tree Walkthrough Demo 2026" \
  --campaign-slug "blessing-tree-walkthrough-demo-2026"
```

## Auth Routes

Current routes under `/api/v1/auth`:

- `POST /local/login`
- `POST /refresh`
- `POST /logout`
- `GET /invite/validate/<token>`
- `POST /invite/accept`

Important current behavior:

- local login returns an access token payload
- refresh token handling is cookie-based
- invite-based onboarding supports local-password acceptance from the invitation funnel
- invite validation now returns onboarding/completion state so the frontend can distinguish a pending invite from an already-accepted account

## Data Model

The current schema covers:

- users and auth identities
- campaigns
- recipient groups and recipients
- wishlists and wishlist items
- sponsors and sponsorships
- donations and fulfillment
- pickup tracking
- label printing
- scan and audit events

Core model files live in `app/models/`.
RBAC feature code lives in `app/features/rbac/`, including:

- `constants.py`
- `services/authorization_service.py`
- `decorators.py`
- `scope.py`
Core DDL lives in:

- `db/migration/V001__Initial_DB.sql`
- `db/migration/V002__Auth_Identity.sql`
- `db/migration/V003__Campaign_User_Roles.sql`
- `db/migration/V004__Campaign_Metadata.sql`
- `db/migration/V005__Campaign_Studio_Support.sql`
- `db/migration/V006__Campaign_Schedule.sql`
- `db/migration/V007__Campaign_Members.sql`
- `db/migration/V008__Campaign_Member_Access_Roles.sql`
- `db/migration/V009__Campaign_Teams.sql`
- `db/migration/V010__Campaign_Team_Roles.sql`
- `db/migration/V011__Campaign_Automation_Runtime.sql`
- `db/migration/V012__Admin_Runtime.sql`
- `db/migration/V013__Campaign_Scoped_Communication_Templates.sql`
- `db/migration/V014__Recipient_Refinement.sql`
- `db/migration/V015__Communication_Audience_Expansion.sql`
- `db/migration/V016__Rename_Families_Feature_Flag.sql`

## Campaign Routes

Current routes under `/api/v1/campaigns`:

- `GET /`
- `POST /`
- `GET /<campaign_id>`
- `PATCH /<campaign_id>`
- `GET /<campaign_id>/access`
- `GET /<campaign_id>/summary`
- `GET /<campaign_id>/studio`
- `GET /<campaign_id>/assignments`
- `POST /<campaign_id>/assignments`
- `GET /<campaign_id>/directory-users`
- `PATCH /<campaign_id>/assignments/<assignment_id>`
- `GET /<campaign_id>/communications/templates`
- `POST /<campaign_id>/communications/templates`
- `PATCH /<campaign_id>/communications/templates/<template_id>`
- `DELETE /<campaign_id>/communications/templates/<template_id>`
- `GET /<campaign_id>/team-workspace`
- `GET /<campaign_id>/members`
- `POST /<campaign_id>/members`
- `GET /<campaign_id>/members/<member_id>`
- `PATCH /<campaign_id>/members/<member_id>`
- `GET /<campaign_id>/member-access-roles`
- `POST /<campaign_id>/members/<member_id>/access-roles`
- `PATCH /<campaign_id>/members/<member_id>/access-roles/<assignment_id>`
- `GET /<campaign_id>/teams`
- `POST /<campaign_id>/teams`
- `PATCH /<campaign_id>/teams/<team_id>`
- `POST /<campaign_id>/teams/<team_id>/members`
- `DELETE /<campaign_id>/teams/<team_id>/members/<member_id>`
- `POST /<campaign_id>/members/<member_id>/link-app-user`
- `POST /<campaign_id>/members/<member_id>/invite-app-access`
- `DELETE /<campaign_id>/members/<member_id>/app-access`
- `GET /<campaign_id>/communications/schedules`
- `POST /<campaign_id>/communications/schedules`
- `PATCH /<campaign_id>/communications/schedules/<schedule_id>`
- `GET /<campaign_id>/schedule`
- `GET /<campaign_id>/events`
- `POST /<campaign_id>/events`
- `PATCH /<campaign_id>/events/<event_id>`
- `DELETE /<campaign_id>/events/<event_id>`
- `GET /<campaign_id>/milestones`
- `PUT /<campaign_id>/milestones`
- `GET /<campaign_id>/readiness`
- `POST /<campaign_id>/ai/draft`
- `GET /<campaign_id>/people-workspace`
- `GET /<campaign_id>/recipient-groups`
- `POST /<campaign_id>/recipient-groups`
- `GET /<campaign_id>/recipient-groups/<group_id>`
- `PATCH /<campaign_id>/recipient-groups/<group_id>`
- `POST /<campaign_id>/recipient-groups/<group_id>/contacts`
- `PATCH /<campaign_id>/recipient-groups/<group_id>/contacts/<contact_id>`
- `DELETE /<campaign_id>/recipient-groups/<group_id>/contacts/<contact_id>`
- `GET /<campaign_id>/recipients`
- `POST /<campaign_id>/recipients`
- `GET /<campaign_id>/recipients/<recipient_id>`
- `PATCH /<campaign_id>/recipients/<recipient_id>`
- `GET /<campaign_id>/recipients/<recipient_id>/wishlist`
- `PUT /<campaign_id>/recipients/<recipient_id>/wishlist`
- `POST /<campaign_id>/recipients/<recipient_id>/wishlist/items`
- `PATCH /<campaign_id>/recipients/<recipient_id>/wishlist/items/<item_id>`
- `DELETE /<campaign_id>/recipients/<recipient_id>/wishlist/items/<item_id>`

Current behavior:

- list is filtered to campaigns visible to the current user
- create is app-admin only
- create can optionally clone setup from an earlier campaign through `source_campaign_id`
- detail, access, and summary require campaign visibility via RBAC
- update requires the `campaign.admin` capability
- directory-user search requires the `campaign.admin` capability and returns active users plus current/inactive role context for that campaign
- Team workspace APIs now expose the member-centric roster, access-role, and team model that will replace the older assignment-first Team Studio flow
- unified schedule reads require `campaign.view`
- manual schedule event CRUD requires `campaign.admin`
- campaign metadata now includes `description`
- multiple campaigns per year are allowed
- Campaign Studio aggregate and section endpoints now power team, communications, milestone, and readiness cards in the frontend studio shell
- schedule APIs now unify manual events with milestone-derived and communication-derived items for the upcoming Studio `Schedule` section
- AI draft actions now cover schedule, communications, team, readiness, and settings planning flows through a campaign-scoped draft/apply contract
- Campaign Studio AI now attempts structured drafts through the configured admin LLM first and falls back to the deterministic draft engine when the LLM is missing, disabled, unavailable, or returns an invalid action payload
- recipient group/contact/recipient/wishlist APIs now provide the backend contract for the future campaign-aware `People` workspace

## Admin Routes

Current routes under `/api/v1/admin`:

- `GET /users`
- `POST /users`
- `PATCH /users/<user_id>/status`
- `POST /invitations/<invitation_id>/resend`
- `GET /llm`
- `PUT /llm`
- `POST /llm/test`
- `GET /health`
- `GET /features`
- `PUT /features/<feature_key>`

Current behavior:

- most admin routes require the app-admin capability
- `GET /features` is readable by authenticated users so the frontend can gate nav/routes consistently
- invitations create local app users and deliver signed invite-accept URLs through the mailer/task path
- app admins can activate or deactivate users without deleting the account record
- LLM settings are stored globally with the API key encrypted at rest
- health reports cover database connectivity, Celery worker state/heartbeat, and the configured LLM endpoint
- the same configured LLM is now the primary draft engine for Campaign Studio AI, while the older deterministic draft logic remains in place as fallback and verification guardrails
- admin LLM test/health now validates the real generation path against the configured model instead of only checking `/models`, so model-access problems surface before users hit the Campaign Studio AI drawer
- the Admin LLM UI can now populate its model combo/input suggestions from the configured provider's `/models` response through `GET /api/v1/admin/llm/models`, and that endpoint now surfaces provider-catalog failures so the UI can explain when it is falling back to presets

## Local Commands

From `blessing-tree-api/`:

```bash
scripts/test.sh
scripts/lint.sh
scripts/coverage.sh
./.venv/bin/python -m celery -A app.celery worker --loglevel=INFO
./.venv/bin/python -m celery -A app.celery beat --loglevel=INFO --schedule=/tmp/blessing-tree-celerybeat-schedule
./.venv/bin/python scripts/dev_smtp_sink.py
```

## Environment Notes

Environment variables are loaded from `app/config/__init__.py` via `python-dotenv`.

Current configuration expects values for at least:

- database connection: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`
- JWT/auth: `JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`

### Logging

Local development writes human-readable logs to stdout and to a rotating file by default:

```text
logs/blessing-tree-api.log
```

Useful logging environment variables:

- `BT_LOG_LEVEL`: default `INFO`
- `BT_LOG_FORMAT`: `human` or `json`
- `BT_LOG_TO_CONSOLE`: default `true`
- `BT_LOG_TO_FILE`: default `true`
- `BT_LOG_FILE`: default `logs/blessing-tree-api.log`
- `BT_LOG_MAX_BYTES`: default `10485760`
- `BT_LOG_BACKUP_COUNT`: default `5`

Docker production uses JSON stdout logs by default through `deploy/docker/blessing-tree.env.example`.
That keeps local operation simple while making the same log stream ready for CloudWatch collection.
- refresh cookie/auth options
- Valkey: `VALKEY_ADDRESS`, `VALKEY_PORT`, `LOG_QUEUE`
- mail transport: `SMTP_SERVER`, `SMTP_PORT`, `SMTP_USE_TLS`, `SMTP_USE_SSL`, `DEFAULT_MAIL_SENDER`

For local development without a real SMTP relay, start the sink and point `.env` at it:

```bash
./.venv/bin/python scripts/dev_smtp_sink.py
```

Then use:

- `SMTP_SERVER=127.0.0.1`
- `SMTP_PORT=1025`
- `SMTP_USE_TLS=false`
- `SMTP_USE_SSL=false`

Captured messages are written under `tmp/dev-mail/`.
- mail settings as needed

Config cleanup notes:

- `SMTP_PORT` is the canonical mail port variable; the app still accepts legacy `SMPT_PORT` for compatibility.
- `VALKEY_ADDRESS` is the canonical cache/broker host variable; `VALKEY_HOST` is also accepted for compatibility.
- Celery now uses a dedicated default queue named `bt`, even when sharing the same local Valkey broker with other projects.
- Scheduled communication delivery requires working SMTP settings; otherwise the worker will still execute schedules, but it will log failed delivery attempts instead of sending mail.
- Admin LLM health checks can probe an OpenAI-compatible `/models` endpoint when an API key and base URL are configured.
- Semantic gift search uses Qdrant when `BT_GIFT_VECTOR_ENABLED=true`, `QDRANT_URL` is reachable, and the global Admin LLM configuration can produce embeddings. SQL remains the source of truth for campaign scope, availability, and authorization.

## Versioning

- Backend build version is stored in `version.json`.
- API route versioning remains in `app/factory.py` as `v1` path construction and should not be used as the backend build version.

Sponsor gift-list merge fields (including `gift.items_list`) group gifts by recipient with a blank line between people, age and gender in the recipient heading when available, and gift bullets showing size, status, and quantity. Ages retain years/months. Multi-line Heading blocks preserve these line breaks at body text size in email previews and delivered email.

Campaign Studio sponsor audience and selected-sponsor sends resolve the same sponsor-specific gift merge fields as the sponsor drawer. Gift templates require sponsor recipients; manual/team sends without sponsor context are rejected before sending. Use the template builder Send Test for sample data.

Staff gift search accepts `available_only=true` to filter OPEN, uncommitted, unreserved gifts with remaining quantity before limiting results. Sponsor drawer searches opt in; other staff gift searches retain their existing default.

### AI email drafting

`POST /api/v1/campaigns/{campaign_id}/communications/templates/ai-draft` requires `campaign.admin`. It accepts `prompt` (up to 4,000 characters), `audience`, `tone` (Friendly/Brief/Formal), and optional `current_content`; returns `subject`, ordered Heading/Text `blocks`, and `warnings`. Uses the existing enabled administrator LLM configuration. Campaign facts, milestones, the prompt, and supplied template text are sent to that configured provider; recipient records are not queried. Generation does not persist templates or send email. Unsupported blocks, HTML, malformed/unknown merge fields, and gift fields outside sponsor drafts are rejected. Disabled/unavailable AI returns 503; invalid output returns 502.
