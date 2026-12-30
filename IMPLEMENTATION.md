# First implementation milestone

Built against the attached HerdMate Application Blueprint, working version 1.0 (December 14, 2026). This source was started in a new project directory because the supplied workspace contained only the blueprint, with no existing application files or Git checkout. The attachment was preserved.

## Defaults chosen for a testable foundation

- Responsive web application; breeders own farm records and adult exhibitors receive explicit animal assignments.
- Email/password Auth with email confirmation and one-time role onboarding.
- One active breeder farm at a time (first membership). Data model permits multiple memberships; a farm selector is a later UI milestone.
- Species-aware animal core with JSONB extension fields. Swine and five breeds are reference data; 114-day gestation is a configurable species default reserved for later breeding workflows.
- One pound-based weight per animal per calendar date. Shared weight records, author-attributed and append-only in this milestone.
- Official identity, lineage and health writes belong to farm breeders. Exhibitors may append weights, photos, journals and show preparation for active assigned animals.
- Private journal entries are author-only; shared notes/health/photos belong to the current animal team.
- Adult-only initial pilot. Youth onboarding, guardian controls and messaging remain blocked pending product decisions.
- No normal hard-delete controls. Archive preserves history and stops new weight/photo/preparation entries until restoration.

## Requested screens

| Screen            | Implemented behavior                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation        | Landing, account forms, email callback, onboarding, cookie sessions, role navigation, settings/export, loading/error/empty states        |
| Breeder dashboard | Counts, active animal cards, task completion, upcoming dates and recent weight trend                                                     |
| Herd              | Add/edit, searchable identifiers and species fields, breed/sex/status filters, sort, UI pagination, archive/restore                      |
| Animal profile    | Shared identity, parent links, audit/record timeline, weights, health, show targets, private photos, journal visibility                  |
| Exhibitor growth  | Assigned animals, weight entry, 7/14/30-day comparison, show plans, adjustable projection date, Recharts and explicit calculation inputs |

## Database and operations

- Three migrations: core tables/policies/RPCs/audit/indexes; private Storage and narrow Realtime publication; species/breed reference data.
- Local seed provides breeder/exhibitor accounts and realistic linked sample records. Never apply it to production.
- No service-role key required by the app. Server actions and RLS both authorize writes.
- In-process PostgreSQL integration tests execute the migration SQL with minimal Auth/Storage harness schemas. These check database policy behavior rather than relying only on UI permissions.
- The README records configuration, local and hosted migrations, deployment, permission matrix, limitations, export and recovery guidance.

## Follow-up scope

Full breeding/litter workflows, multi-farm switching, feeding, task creation/snoozing, actual show results, guardian controls, moderated messaging, full dataset cursor pagination, full-account export, usage metering, print reports and password-reset UI are intentionally outside this first foundation. Live Supabase email/storage/realtime verification requires a configured development project; test harness results cannot establish those integrations.
