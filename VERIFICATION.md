# Verification — first foundation

Verified December 14, 2026 (America/Los_Angeles).

| Check                                                   | Result                                                |
| ------------------------------------------------------- | ----------------------------------------------------- |
| pnpm frozen lockfile installation                       | Passed                                                |
| Type checking, starting without generated `.next` types | Passed; `next typegen` runs before `tsc --noEmit`     |
| ESLint                                                  | Passed with no errors or warnings                     |
| Prettier                                                | Passed                                                |
| Optimized Next.js production build                      | Passed                                                |
| Unit/domain tests                                       | 15 passed                                             |
| PostgreSQL migration and RLS integration tests          | 13 passed                                             |
| Production browser workflows                            | 14 passed: 7 scenarios at desktop and phone viewports |
| Browser runtime errors on public/core pages             | None observed                                         |
| Horizontal overflow on desktop/phone core pages         | None observed                                         |

The browser suite exercised animal creation, search, editing, archive and restore; read-only archived weight history; exhibitor assignments and identity restrictions; direct access to an unassigned animal; weight entry, duplicate-date errors and persistence after reload; show plans and comparison-window selection; keyboard dialog focus; health records; private journal entries; compressed photos; and responsive page layout. Tests ran against `next start` using an isolated Chromium runtime. Phone coverage is Chromium device emulation, not a physical iPhone or Safari verification.

The SQL tests execute the core and Storage/Realtime migrations in PGlite with small Auth and Storage harness tables and separate authenticated users. They test farm isolation, author attribution, private journal and farm-health visibility, identity write restrictions, parent-farm constraints, assignment revocation, archive preservation, Storage object paths, disabled messaging writes and atomic onboarding/show workflows. Reference-data migration SQL was also applied in a separate migration smoke check.

The installed application stack was Next.js 16.5.1, React 19.3.1, Supabase SSR 0.12.7 / JavaScript 2.120.0, TypeScript 5.9.3 and pnpm 11.25.0. Runtime dependencies and the pnpm lockfile are included in the source manifest; generated bundles and installed packages are excluded from delivery.

No external Supabase project or Vercel deployment was created. Email delivery, a real GoTrue sign-in session, Storage HTTP uploads and Realtime delivery still require the documented live development-project smoke checks. The app can be reviewed immediately in its isolated browser demo. Messaging and youth onboarding remain disabled for this adult pilot.
