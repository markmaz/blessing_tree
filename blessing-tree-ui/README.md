# Blessing Tree UI

## Overview

The frontend is a React 19 + TypeScript + Vite application with:

- authenticated routing
- a protected app shell
- pages for dashboard, campaign-aware people, sponsors, gifts, reports, Ask
  Blessing Tree, and admin
- Bootstrap-based styling
- a direct local-login flow bridged to the Flask backend auth routes

## Current Status

- `src/app/App.tsx` uses nested protected routes with `AppLayout`.
- `src/shared/api/authApi.ts` already calls the backend local login route.
- The frontend now completes local login directly on `/login` and includes backend refresh-cookie handling.
- The invite onboarding page at `/auth/register` supports local password setup from the invitation funnel.
- The invite onboarding page now also distinguishes pending vs already-completed invitations and routes already-onboarded users back to sign-in cleanly.
- The frontend now has Playwright browser E2E coverage for invite onboarding, create-from-previous-campaign, and communications template save flows against the local running stack.
- The frontend now consumes the protected campaign APIs through a campaign provider, top-bar switcher, campaign list, campaign detail page, and a campaign-aware dashboard.
- Campaign Studio now has real Team, Communications, Schedule, Readiness, and Settings sections backed by the new backend studio APIs.
- The Schedule surface is now calendar-first, with a navigable month view, color-coded milestones/communications/events, and modal editing directly from the calendar grid.
- The Studio AI rail can now draft and apply new schedule events, milestones, and communication schedules from prompt input, and the readiness surface still includes schedule-specific warnings from the backend.
- Success alerts in Studio and campaign management flows now fade and dismiss themselves automatically after a short interval.
- The Team section is now a member-centric workspace with a roster table, filters, team management, and Query Forge-style edit drawers for people, access roles, app access, and operational teams.
- The Team workspace now separates responsibilities more clearly: person drawers focus on profile and app access, while team drawers own team setup and membership changes.
- The Team workspace now uses two first-class tables instead of a side rail: a People table for roster/access management and a Teams table for operational group management.
- The Team workspace is now intentionally reduced to search-plus-sort controls: compact top stats, a People card with search and sortable columns, and a Teams card with the same simpler interaction model.
- The Team section now also includes inline concept help for roster terms such as `Member Type`, `App Access`, `App Access Roles`, and `Teams`, and the Studio AI drawer now exposes the same Team glossary when the Team section is active.
- The Team workspace now consumes the backend-provided app access role catalog, so role labels and descriptions are no longer duplicated in the frontend.
- Directory member Details show age followed by the existing gender (for example, `8, Female`), omit missing gender, preserve infant month units, and retain room information.
- The old placeholder `Families` page is now replaced by a campaign-aware `People` section with child routes at `/campaigns/:campaignId/people/intake` and `/campaigns/:campaignId/people/directory`, splitting new intake work from searchable directory maintenance.
- The Reports page now uses the selected campaign's People workspace data for live group, people, wishlist, and coordination reporting instead of placeholder scheduled-report rows.
- The Admin area now uses left-sidebar child navigation under `Admin` for user management, LLM configuration, health checks, and app capabilities.
- The User Management child page now uses a Query Forge-style workspace with a searchable/sortable table, row action menu, invite drawer, and user detail drawer.
- User Management now also includes Query Forge-style status filter cards for `All`, `Active`, and `Invited` above the table.
- User status changes now happen from the row action menu, where admins can activate or deactivate accounts.
- The communications section is now a template-only builder with a collapsible tool rail, metadata/content editing, a stronger rendered preview surface, a builder-side merge-field drawer, heading/text/image content blocks, and inline uploads for small embedded images; the Studio AI panel now opens as a hidden right drawer instead of taking permanent page width.
- The dates section now saves campaign milestone dates through the studio.
- A Vitest + Testing Library harness now exists for automated frontend tests.
- The protected app shell footer now shows `QueryForge, LLC` copyright plus frontend and backend version numbers.
- App admins can now create campaigns from the campaign library UI.
- Campaign managers and app admins can now update campaign metadata, dates, and status from the detail page and Studio settings section.
- Several older UI docs were delivery-era summaries and have been consolidated.

## Routes

Public routes:

- `/login`
- `/auth/callback`
- `/auth/register`

Protected routes:

- `/`
- `/campaigns`
- `/campaigns/:campaignId`
- `/campaigns/:campaignId/studio`
- `/campaigns/:campaignId/people/intake`
- `/campaigns/:campaignId/people/directory`
- `/donations`
- `/reports`
- `/admin`
- `/admin/users`
- `/admin/llm`
- `/admin/health`
- `/admin/capabilities`

Route constants live in `src/app/routes.ts`.

## Important Files

- `src/app/App.tsx`: router and protected shell wiring
- `src/shared/ui/layout/AppLayout.tsx`: sidebar/topbar app shell
- `src/features/auth/model/authContext.tsx`: client auth state
- `src/shared/api/authApi.ts`: frontend auth API client
- `src/shared/api/client.ts`: shared authenticated fetch layer with refresh-on-401 handling
- `src/features/campaigns/`: campaign API client, state, and UI components
- `src/features/admin/`: admin API client, feature-flag context, and admin workspace cards
- `src/pages/CampaignStudioPage.tsx`: Campaign Studio workspace and section routing
- `src/features/campaigns/api/campaignStudioApi.ts`: studio aggregate and mutation API client
- `src/features/campaigns/model/useCampaignStudio.ts`: studio state and reload/mutation flow
- `src/features/campaigns/ui/CampaignEditorForm.tsx`: reusable create/update campaign editor
- `src/pages/`: current page-level UI

## Local Commands

From `blessing-tree-ui/`:

```bash
npm run dev
npm run build
npm run lint
npm run test
npm run test:e2e
npm run preview
```

## Environment

Current frontend API configuration:

- `VITE_API_BASE_URL`

If unset, the frontend defaults to:

```text
http://localhost:5000
```

## Auth Flow Today

Current sequence:

1. user submits email/password on `/login`
2. frontend calls `POST /api/v1/auth/local/login`
3. backend returns an access token and sets the refresh cookie
4. frontend stores the access token and enters the protected app
5. on reload without a stored token, the frontend attempts `POST /api/v1/auth/refresh` to restore the session from the refresh cookie

Invitation sequence:

1. app admin creates a user from `/admin`
2. backend creates an invitation and sends a signed accept link
3. invited user opens `/auth/register?token=...`
4. invited user sets up a local password
5. successful password setup marks the invitation accepted
6. backend issues the refresh cookie and the frontend completes session bootstrap normally

If the invite was already accepted, the page now switches into a completion state and sends the user back to standard sign-in instead of showing onboarding controls again.

Active API calls should now be built on `src/shared/api/client.ts`, which retries once through `POST /api/v1/auth/refresh` after a 401 and keeps local auth storage synchronized.

## Documentation Notes

The following older files are retained only as redirects to the current docs:

- `PROJECT_SUMMARY.md`
- `SETUP.md`
- `COMMANDS.md`
- `INDEX.md`
- `FINAL_SUMMARY.txt`

- Sponsor gift-list samples show separate recipient sections with age, gender, and gift bullets; multi-line Heading blocks preview at normal body size with line breaks preserved.

- Gift searches inside sponsor records show only available gifts, including after a commitment refresh; the result count and empty message reflect the available results.

- Gift Search supports sortable Gift, Recipient, Workflow, and Details headers; Sort by adds recipient name, age, gender, group, sponsor, quantity, cost, and label. All/Available/Unavailable filters operate on current search results, reset pagination, and apply to exports. Age sorting compares months and years correctly.

### AI email template drafts

Template editors can select **Draft with AI**, describe the message, and choose a tone. The dialog previews a subject and Heading/Text blocks before applying them. Replace updates the subject and all blocks; Add below preserves the current subject and existing blocks. Applying only changes the editor: Save Template remains required, and no email is sent. Review placeholders and sample merge-field values before saving.

Sponsor Directory expanded gift tables and exports include recipient Details (age, then gender). Missing values are omitted; months retain their unit.

Gift Search availability buttons request matching gifts from the server before its result limit, rather than filtering only a previously fetched subset. Results still respect the search query and server cap.

Gift Status sponsor names link directly to the campaign Sponsor Directory with that sponsor record open. Links require sponsor-view access. Closing the linked record clears its URL selection; missing or cross-campaign IDs show a notice. Gift name and workflow controls open gift details separately.
