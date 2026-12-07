# Archive decision · Phase 2A-R

**Superseded by V3.** Local tag `archive/phase-2a-drizzle-v2` and branch `phase-2/foundation` both preserve `324e9b0`. The reconciliation branch starts at `6eb767c`, the docs-only child of baseline `59d46ed`. Nothing was pushed. Use Git's `git show <tag>:<path>` to inspect an individual archived artifact.

The experiment used a root application, server-only database client, validation, a reference migration and seed, local database container and integration tests. **Superseded by V3:** Drizzle, the Next.js `/api/health` handler, and the experimental package manifest and lockfile. V3 assigns database access, migrations, health and decisions to a separate NestJS backend using Prisma. The archived build, lint, audit and live HTTP transcripts belong only to the experiment. The sole document changed in its code commit was `docs/15-environments-and-ops.md`.

| Review for reuse after approval | Tagged artifact | Boundary |
|---|---|---|
| Local PostgreSQL | `archive/phase-2a-drizzle-v2:compose.yaml` (Superseded by V3 experiment) | Reassess local port, credentials and database compatibility before adapting. |
| NZ region spelling and stable keys | `archive/phase-2a-drizzle-v2:scripts/reference-data.mjs` (Superseded by V3 experiment) | Reuse the 16 region values. Industries remain labelled test fixtures until the owner supplies the list. |
| Reference table shape | `archive/phase-2a-drizzle-v2:drizzle/0000_reference_data.sql` (Superseded by V3) | Re-express UUIDs, UTC instants, country and uniqueness in Prisma and reviewed migration SQL. |
| Verification ideas | `archive/phase-2a-drizzle-v2:tests/foundation.test.ts` (Superseded by V3 experiment) | Test missing config, empty DB migration/replay, seed uniqueness, preservation of admin edits and minimal degraded health through the future API. |
| Historical evidence | `archive/phase-2a-drizzle-v2:docs/15-environments-and-ops.md` (Superseded by V3 experiment) | Compare by tag. The current ops plan describes a future deployment. |

At the reconciliation base, both package files match main. **Superseded by V3** (archived paths). Tracked source and working-tree path checks confirmed the experiment's ORM config/migrations, `src/server` and `src/app/api` are absent. Layout is **B**: root `src/app`, `public`, `next.config.ts` and package files exist. The two target application directories do not.

The [copy claims register](11-copy-claims-register.md) classifies 83 claim rows and 31 supporting-label rows. The [HTML audit](00-repo-audit.md) independently found 114 rendered bare-hash links from 11 literal source locations. Both totals equal 114 by coincidence.
