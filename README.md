# HerdMate

A single Next.js App Router + TypeScript application for livestock breeders and exhibitors, built from the December 14, 2026 application blueprint. Swine is the initial species; configurable species attributes keep the shared animal model extensible.

## Run the demo

Requirements: Node 24 LTS (22+ supported), pnpm 11.25.0. Use pnpm throughout.

```bash
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000, then **Explore the demo**. Leave both Supabase variables empty for demo mode. The sample farm supports local animal creation/editing, search/filter/sort/pagination, archive/restore, journal and health entries, compressed photos, show plans, and weight projections. Demo changes persist in this browser only. Settings can export loaded records or reset the sample farm. **Try exhibitor view** limits the demonstration to assigned animals. Demo accounts are illustrative and are never sent to Supabase.

## Stack and project map

- Next.js App Router, React, strict TypeScript.
- Tailwind CSS 4, shadcn/ui-style source components built on Radix Dialog/Slot, Lucide icons; configuration in `components.json`.
- React Hook Form and Zod for forms and server validation; Recharts for recorded/projected weights.
- Supabase PostgreSQL, cookie-based Auth via `@supabase/ssr`, private Storage and scoped Realtime foundation.
- `src/app`: public landing, authentication/onboarding, protected workspace pages and server actions.
- `src/lib`: domain types, validation, UTC date/growth calculations, permission helpers and Supabase clients.
- `supabase/migrations`: schema, RLS, transactional onboarding/assignment/show RPCs, audit triggers, Storage policies, Realtime publication and swine reference data.
- `tests`: calculation/validation/permission tests, SQL migration + RLS integration tests, desktop/mobile Playwright workflows.

## Local Supabase

Install Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) first. With Docker running:

```bash
pnpm dlx supabase@latest start
pnpm dlx supabase@latest db reset
pnpm dlx supabase@latest status
```

`db reset` is destructive to this **local development database**. It applies migrations and the local fixture seed when that file is present. The fixture seed is ignored by Git and is not included in the public repository; a fresh checkout can use demo mode or create accounts through local Supabase Auth. Copy the reported API URL and anon key into `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-local-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart `pnpm dev` after environment changes. `SUPABASE_SERVICE_ROLE_KEY` is an optional server-only placeholder; no application path uses it. Never prefix it with `NEXT_PUBLIC_` or place it in client code. The app uses caller JWTs and RLS for every operation.

The local development seed creates breeder and exhibitor fixture accounts for local use only.

The local seed creates Cedar Creek Farm, Willow, Copper, Scout, Scout’s exhibitor assignment, five weights, a fair target, a health reminder and tasks. Dates are relative to reset day. Email confirmations for new local signups appear in the local Supabase mail inbox shown by `supabase status`. Existing fixture users are preconfirmed. The seed expects Supabase’s `extensions.pgcrypto` and Auth schema; integration tests use an in-process PostgreSQL harness instead.

## Hosted Supabase and Vercel

1. Create a separate development Supabase project. Use the CLI to log in and link it, then review/apply migrations:

   ```bash
   pnpm dlx supabase@latest login
   pnpm dlx supabase@latest link --project-ref YOUR_DEV_PROJECT_REF
   pnpm dlx supabase@latest db push --dry-run
   pnpm dlx supabase@latest db push
   ```

2. Do **not** apply local fixture data to a real project. Swine/breeds are already included in migration 003.
3. Set the project URL and anon key in `.env.local`. Either the legacy anon key or a supported publishable key can fill the public key setting. Enable email/password Auth, keep email confirmation enabled, set minimum password length to 12, and configure Site URL plus `https://YOUR_APP/auth/callback` in the redirect allowlist.
4. Register and confirm a breeder account, finish onboarding and create a farm. Register/confirm/onboard an adult exhibitor account. On an animal profile, **Assign exhibitor** by exact account email. Reassignment revokes the previous assignment immediately.
5. Import the source into a GitHub repository and connect it to Vercel. Use Node 24, `pnpm install --frozen-lockfile`, `pnpm build`, default Next.js output, and set the three public environment values for the deployment. Set `NEXT_PUBLIC_SITE_URL` to its canonical HTTPS origin. Apply reviewed migrations before deploying code that requires them.
6. Exercise the live Auth email callback, uploads and assignment flows with test accounts before inviting users. This build has no credentials and does not create or deploy an external project automatically.

## What is implemented

- Responsive shell, landing, sign-in, registration, email callback, sign-out and one-time role onboarding. Adult confirmation gates this initial pilot at onboarding and at assignment RPC level.
- Breeder dashboard: active/female/male/bred counts, task completion, upcoming health/show/task dates, animal quick links and a growth chart.
- Shared animal management: configurable species fields, breed/sex/status, dates, same-farm/species lineage, location, shared notes, unique farm identifier, search, breed/status filters, sort, six-row UI pagination, edit, archive and restore.
- Profiles: overview, audit timeline, weights, official health events, parents, shows, compressed private photos and private/shared journal entries. Exhibitors cannot edit identity or official health records.
- Exhibitor assigned-animal view, weight entry, show creation with atomic entry/target range and transparent weight projection.
- SQL policies enforce farm isolation independently of UI, active assignment reads/writes, author attribution, private journal visibility, shared health visibility, soft archive behavior and private Storage path permissions.
- Realtime publication and a subscription cleanup helper exist for future approved messages; **messaging is disabled**. No conversation creation/message insertion grants or policies are exposed.

## Projection method

Weights are stored in pounds, one measurement per animal per calendar date. Date-only records use UTC calendar arithmetic so daylight-saving transitions do not change day counts. Birth, weight and health dates cannot be future dates.

1. Latest = latest non-future measurement.
2. Comparison = earliest earlier measurement **within 7, 14 or 30 days of the latest measurement**. No fallback silently borrows older records.
3. Average daily gain = (latest weight − comparison weight) / days between measurements.
4. Weekly gain = daily gain × 7.
5. Projected show weight = latest weight + daily gain × calendar days from the **latest measurement date** to selected show date.

The screen exposes the actual dates and weights used. It flags insufficient observations, fewer than three measurements, a latest weight older than 14 days, a negative or >4 lb/day rate (a swine review cue, not a veterinary rule), and past show dates. Missing-data projections are blank; past shows are not forecast. Users can change the window or projection date. A constant gain assumption is explicit. Target comparisons are estimates, not feeding advice.

## Permissions

| Record/action                          | Breeder in owning farm               | Active assigned exhibitor            | Unrelated account |
| -------------------------------------- | ------------------------------------ | ------------------------------------ | ----------------- |
| Animal identity, lineage, shared notes | Read/create/edit/archive             | Read                                 | Denied            |
| Weights                                | Read/append for active animal        | Read/append as self                  | Denied            |
| Official health                        | Read/create                          | Read shared records                  | Denied            |
| Journal                                | Shared entries + own private entries | Shared entries + own private entries | Denied            |
| Photos                                 | Read/append for active animal        | Read/append for active animal        | Denied            |
| Show plans                             | Farm plans and animal entries        | Own plans + assigned animal entries  | Denied            |
| Tasks                                  | Read/update/create at DB level       | Denied                               | Denied            |
| Assignments                            | Replace via scoped RPC               | Own active relationship              | Denied            |
| Profile                                | Own profile                          | Own profile                          | Denied            |
| Messages                               | Approved membership reads only       | Approved membership reads only       | Denied            |

Important boundaries:

- Ordinary users cannot grant themselves farm membership, change their role after onboarding or approve their own assignments. Core lineage has composite foreign keys to keep parent records in the same farm and species.
- Animal notes are **shared**; use a private journal entry for personal observations. Breeders do not see private exhibitor journals.
- Application reads are bounded: 1,000 animals, 1,000 records per animal collection, 200 shows/tasks. Herd and weight history paginate the loaded results. This is appropriate for the initial pilot; server-side cursor pagination and farm switching remain follow-up work for larger farms. The first breeder farm is the active farm.
- Signed photo URLs expire after one hour; refresh the page to renew them. A signed URL already issued can remain usable until expiry after assignment revocation. The DB/API prevents subsequent reads and URL creation immediately.
- Input photos must be JPEG/PNG/WebP under 10 MB; browser re-encodes to WebP at max 1,600 px and rejects compressed output over 2 MB. Bucket type/size limits enforce the server boundary. Storage paths are `organization/animal/random-uuid.webp`. Failed metadata writes attempt to remove the unreferenced object.
- Server reads validate the user against Supabase Auth; proxy refreshes cookie sessions. All server actions validate inputs and recheck access. There is no service-role bypass.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm test` runs calculations plus the **actual migration SQL** in PGlite, with Auth/Storage stand-ins and authenticated role impersonation. It checks RLS farm isolation, private records, assignment revocation, forged authors, identity edits, cross-farm lineage, storage paths, onboarding and archive behavior. It does not emulate GoTrue, the Storage HTTP API or Supabase Realtime delivery. Playwright covers demo create/edit/archive, reload persistence, exhibitor restrictions, show plans, duplicate-weight errors, keyboard dialogs and phone/desktop overflow, health and journal entry, and compressed photo persistence. Browser tests start the production server, so build first. Run them with both Supabase public settings absent to select demo mode. An optional `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can point to an existing Chromium binary.

CI repeats lint/typecheck/unit + SQL tests/build/desktop + phone browser workflows. Perform the live smoke scenarios below on a real development Supabase instance before a pilot.

### Live smoke scenarios

- Breeder signs up, confirms email, onboards, adds an animal and uploads a photo; reload preserves it.
- Adult exhibitor signs up and onboards; breeder assigns by email. Exhibitor can read the animal, append weights/journals/show plans, and upload a photo; cannot update identity or official health.
- Another farm and an unrelated exhibitor cannot read animal records or sign a photo URL.
- Farm-only health and another author’s private journal are absent for the exhibitor.
- Reassign then archive the animal: old exhibitor loses DB/API access; breeder retains history. Previously signed photo URLs expire within one hour.
- Sign out, refresh and directly request a protected route: sign-in is required.

## Recovery and early free-plan operations

Do not treat browser demo storage as a backup. Before using real records, set an export schedule and test restoration. Settings exports only the loaded, authorized snapshot; it excludes Auth secrets and Storage bytes and is **not a full backup**.

For a development hosted project, use the Supabase CLI database export flow and separately export the private Storage bucket. Keep dumps and photos encrypted outside the application and source repository. Review the official [backup documentation](https://supabase.com/docs/guides/platform/backups) for the project’s actual plan before relying on managed backups. Capture schema and data separately with `supabase db dump` and `supabase db dump --data-only --use-copy`; Auth/Storage administrative schemas and object bytes need separate documented handling. Test restore into a disposable project, reapply schema/grants/policies, restore records and bucket objects, and verify assignment/health visibility before switching users. Do not restore over a live farm without a reviewed recovery plan.

Use bounded queries, small compressed photos and active-screen-only Realtime subscriptions. Monitor database size, Storage usage, egress and Auth activity in the Supabase dashboard; this build does not yet show plan usage inside the app. Plan limits and backup features can change: review the [current pricing](https://supabase.com/pricing). If a development free project pauses, restore/resume it in the Supabase dashboard, wait for database/API availability and run the smoke scenarios. Keep source-controlled migrations and independent exports available.

## Deliberate next milestones

Breeding/farrowing/litter workflows, task creation/snoozing, feeding schedules, guardian consent and youth onboarding, approved moderated messaging, notifications UI, full profile/farm editing, farm switching, server-paginated large datasets, print summaries, actual show results, password recovery UI and multi-species operator settings remain future work. No marketplace, unrestricted messaging, offline sync or production readiness is implied by this foundation.
