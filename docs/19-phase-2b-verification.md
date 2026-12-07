# Phase 2B · local verification, 7 December 2026

## Frontend baseline and relocation

Two independent Git worktrees used the same Node/npm toolchain and locked dependencies. Both installs added 354 packages. Typecheck exited 0 with no output on both. ESLint exited 1 on both, with the same final line:

```text
✖ 60 problems (35 errors, 25 warnings)
```

The build exited 0 in both worktrees, reached 17/17 static entries and produced the same routes. The post-move route output follows.

```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /article
├ ○ /contact
├ ○ /editorial-guidelines
├ ○ /faqs
├ ○ /featured
├ ○ /how-it-works
├ ○ /industries
├ ○ /locations
├ ○ /press-releases
├ ○ /pricing
├ ○ /privacy
├ ○ /terms
└ ○ /why-us


○  (Static)  prerendered as static content
```

## Part 1 Git exit checks

```text
> git log --oneline --graph
* e19afd7 docs: record layout verification and owner decisions
* 2933e41 chore: align ignores and developer paths with frontend root
* 1a79ca1 refactor: move frontend files into their application root
* 7a52054 docs: reconcile Phase 2A with the V3 architecture
* 6eb767c docs: record Phase 2A foundation decisions and design
* 59d46ed docs: Phase 0-1 baseline
*   d3b77fb Merge pull request #9 from ParmDN/Pre-Launch
|\
| * c883a8d Update footer categories and rename Why Publish to Why Us
* | 07542bb Merge pull request #8 from ParmDN/Pre-Launch
|\|
| * 4cd7a79 Update directory listings to use two-column layout
* | 02bfa0f Merge pull request #7 from ParmDN/Pre-Launch
|\|
| * cd95ff4 Update layout, styling, and copy across major pages
* | 78fcbb1 Merge pull request #6 from ParmDN/Pre-Launch
|\|
| * dff17e4 Add new pages: industries, locations, contact, editorial-guidelines, fix navigation and SEO
* | 4074352 Merge pull request #5 from ParmDN/Pre-Launch
|\|
| * 38c226f Update template.css
* | f07a3e9 Merge pull request #4 from ParmDN/Pre-Launch
|\|
| * dfc20d0 Update UI templates and header component
* | 1e75ff0 Merge pull request #3 from ParmDN/Pre-Launch
|\|
| * d897dfd Refine UI: dynamic content, global hover effects, and header styling
* | f00d14e Merge pull request #2 from ParmDN/Pre-Launch
|\|
| * cc4dce8 Add article, why-us, how-it-works, faqs, and pricing pages; Implement global Header/Footer components; Fix site navigation
|/
*   95c4f89 Merge pull request #1 from ParmDN/Pre-Launch
|\
| * ae8b0df Update homepage content before pre-launch branch push.
|/
* b4e5853 Build press release homepage with new styling and image assets.
* aba4c9e Initial commit from Create Next App

> git diff -M --stat main
 .gitignore                                         |  12 +-
 AGENTS.md                                          |   2 +-
 README.md                                          |  10 +-
 docs/00-repo-audit.md                              | 242 +++++++++++++++++++++
 docs/00a-spec-v3-delta.md                          |  39 ++++
 docs/01-route-map.md                               |  49 +++++
 docs/02-decision-log.md                            | 121 +++++++++++
 docs/03-user-stories.md                            |  89 ++++++++
 docs/04-tech-options.md                            |  15 ++
 docs/05-implementation-plan.md                     |  75 +++++++
 docs/06-page-map.md                                | 107 +++++++++
 docs/07-navigation.md                              |  36 +++
 docs/08-user-journeys.md                           | 162 ++++++++++++++
 docs/09-screen-inventory.md                        | 118 ++++++++++
 docs/10-design-system.md                           |  54 +++++
 docs/11-copy-claims-register.md                    | 215 ++++++++++++++++++
 docs/12-data-model.md                              | 107 +++++++++
 docs/13-permission-matrix.md                       |  27 +++
 docs/14-privacy-data-map.md                        |  37 ++++
 docs/15-environments-and-ops.md                    |  41 ++++
 docs/16-monorepo-migration-plan.md                 |  69 ++++++
 docs/17-api-conventions.md                         |  33 +++
 docs/18-phase-2a-archive-note.md                   |  17 ++
 docs/adr/ADR-001-database-and-orm.md               |  29 +++
 docs/adr/ADR-002-authentication.md                 |  30 +++
 docs/adr/ADR-003-media-storage.md                  |  27 +++
 docs/adr/ADR-004-scheduler-queue.md                |  27 +++
 docs/adr/ADR-005-transactional-email.md            |  29 +++
 .../ADR-006-cross-origin-sessions-and-domains.md   |  31 +++
 docs/adr/ADR-007-deployment-and-environments.md    |  31 +++
 docs/wireframes/account-entry.html                 |   8 +
 docs/wireframes/activate.html                      |   8 +
 docs/wireframes/archive.html                       |   8 +
 docs/wireframes/article.html                       |   8 +
 docs/wireframes/client.html                        |   8 +
 docs/wireframes/editor-1.html                      |   8 +
 docs/wireframes/editor-2.html                      |   8 +
 docs/wireframes/editor-3.html                      |   8 +
 docs/wireframes/editor-4.html                      |   8 +
 docs/wireframes/editor-5.html                      |   8 +
 docs/wireframes/editor-6.html                      |   8 +
 docs/wireframes/editor-7.html                      |   8 +
 docs/wireframes/featured.html                      |   8 +
 docs/wireframes/follow-login.html                  |   8 +
 docs/wireframes/following.html                     |   8 +
 docs/wireframes/home.html                          |   8 +
 docs/wireframes/index.html                         |   8 +
 docs/wireframes/industries-detail.html             |   8 +
 docs/wireframes/industries.html                    |   8 +
 docs/wireframes/locations-detail.html              |   8 +
 docs/wireframes/locations.html                     |   8 +
 docs/wireframes/login.html                         |   8 +
 docs/wireframes/newsroom.html                      |   8 +
 docs/wireframes/operations.html                    |   8 +
 docs/wireframes/pending.html                       |   8 +
 docs/wireframes/preferences.html                   |   8 +
 docs/wireframes/publisher-login.html               |   8 +
 docs/wireframes/queue.html                         |   8 +
 docs/wireframes/reader.html                        |   8 +
 docs/wireframes/readers.html                       |   8 +
 docs/wireframes/receipt.html                       |   8 +
 docs/wireframes/register.html                      |   8 +
 docs/wireframes/resumed.html                       |   8 +
 docs/wireframes/review.html                        |   8 +
 docs/wireframes/saved-empty.html                   |   8 +
 docs/wireframes/saved.html                         |   8 +
 docs/wireframes/search.html                        |   8 +
 docs/wireframes/submitted.html                     |   8 +
 docs/wireframes/verify.html                        |   8 +
 eslint.config.mjs => frontend/eslint.config.mjs    |   0
 html-to-jsx.js => frontend/html-to-jsx.js          |   0
 next.config.ts => frontend/next.config.ts          |   0
 package-lock.json => frontend/package-lock.json    |   0
 package.json => frontend/package.json              |   0
 postcss.config.mjs => frontend/postcss.config.mjs  |   0
 {public => frontend/public}/assets/agri_tech.png   | Bin
 .../public}/assets/auckland-hero.png               | Bin
 .../public}/assets/biotech_dunedin.png             | Bin
 {public => frontend/public}/assets/favicon.png     | Bin
 .../public}/assets/fintech_hero.png                | Bin
 {public => frontend/public}/assets/logo-tpr-1.png  | Bin
 {public => frontend/public}/assets/logo-tpr-3.png  | Bin
 {public => frontend/public}/assets/logo-tpr.png    | Bin
 .../public}/assets/press-release-logo.png          | Bin
 .../public}/assets/press-release-mark.png          | Bin
 .../public}/assets/saas_funding.png                | Bin
 .../public}/assets/sustainable_packaging.png       | Bin
 {public => frontend/public}/file.svg               |   0
 {public => frontend/public}/globe.svg              |   0
 {public => frontend/public}/next.svg               |   0
 {public => frontend/public}/vercel.svg             |   0
 {public => frontend/public}/window.svg             |   0
 {src => frontend/src}/app/article/article.css      |   0
 {src => frontend/src}/app/article/page.tsx         |   0
 {src => frontend/src}/app/contact/layout.tsx       |   0
 {src => frontend/src}/app/contact/page.tsx         |   0
 .../src}/app/editorial-guidelines/layout.tsx       |   0
 .../src}/app/editorial-guidelines/page.tsx         |   0
 {src => frontend/src}/app/faqs/faqs.css            |   0
 {src => frontend/src}/app/faqs/layout.tsx          |   0
 {src => frontend/src}/app/faqs/page.tsx            |   0
 {src => frontend/src}/app/favicon.ico              | Bin
 {src => frontend/src}/app/featured/layout.tsx      |   0
 {src => frontend/src}/app/featured/page.tsx        |   0
 {src => frontend/src}/app/globals.css              |   0
 .../src}/app/how-it-works/how-it-works.css         |   0
 {src => frontend/src}/app/how-it-works/layout.tsx  |   0
 {src => frontend/src}/app/how-it-works/page.tsx    |   0
 {src => frontend/src}/app/industries/layout.tsx    |   0
 {src => frontend/src}/app/industries/page.tsx      |   0
 {src => frontend/src}/app/layout.tsx               |   0
 {src => frontend/src}/app/locations/layout.tsx     |   0
 {src => frontend/src}/app/locations/page.tsx       |   0
 {src => frontend/src}/app/page.tsx                 |   0
 .../src}/app/press-releases/layout.tsx             |   0
 {src => frontend/src}/app/press-releases/page.tsx  |   0
 {src => frontend/src}/app/pricing/layout.tsx       |   0
 {src => frontend/src}/app/pricing/page.tsx         |   0
 {src => frontend/src}/app/pricing/pricing.css      |   0
 {src => frontend/src}/app/privacy/page.tsx         |   0
 {src => frontend/src}/app/template.css             |   0
 {src => frontend/src}/app/terms/page.tsx           |   0
 {src => frontend/src}/app/why-us/layout.tsx        |   0
 {src => frontend/src}/app/why-us/page.tsx          |   0
 {src => frontend/src}/app/why-us/why-us.css        |   0
 {src => frontend/src}/components/Footer.tsx        |   0
 {src => frontend/src}/components/Header.tsx        |   0
 tsconfig.json => frontend/tsconfig.json            |   0
 128 files changed, 2185 insertions(+), 8 deletions(-)

> git diff -M --summary main
 create mode 100644 docs/00-repo-audit.md
 create mode 100644 docs/00a-spec-v3-delta.md
 create mode 100644 docs/01-route-map.md
 create mode 100644 docs/02-decision-log.md
 create mode 100644 docs/03-user-stories.md
 create mode 100644 docs/04-tech-options.md
 create mode 100644 docs/05-implementation-plan.md
 create mode 100644 docs/06-page-map.md
 create mode 100644 docs/07-navigation.md
 create mode 100644 docs/08-user-journeys.md
 create mode 100644 docs/09-screen-inventory.md
 create mode 100644 docs/10-design-system.md
 create mode 100644 docs/11-copy-claims-register.md
 create mode 100644 docs/12-data-model.md
 create mode 100644 docs/13-permission-matrix.md
 create mode 100644 docs/14-privacy-data-map.md
 create mode 100644 docs/15-environments-and-ops.md
 create mode 100644 docs/16-monorepo-migration-plan.md
 create mode 100644 docs/17-api-conventions.md
 create mode 100644 docs/18-phase-2a-archive-note.md
 create mode 100644 docs/adr/ADR-001-database-and-orm.md
 create mode 100644 docs/adr/ADR-002-authentication.md
 create mode 100644 docs/adr/ADR-003-media-storage.md
 create mode 100644 docs/adr/ADR-004-scheduler-queue.md
 create mode 100644 docs/adr/ADR-005-transactional-email.md
 create mode 100644 docs/adr/ADR-006-cross-origin-sessions-and-domains.md
 create mode 100644 docs/adr/ADR-007-deployment-and-environments.md
 create mode 100644 docs/wireframes/account-entry.html
 create mode 100644 docs/wireframes/activate.html
 create mode 100644 docs/wireframes/archive.html
 create mode 100644 docs/wireframes/article.html
 create mode 100644 docs/wireframes/client.html
 create mode 100644 docs/wireframes/editor-1.html
 create mode 100644 docs/wireframes/editor-2.html
 create mode 100644 docs/wireframes/editor-3.html
 create mode 100644 docs/wireframes/editor-4.html
 create mode 100644 docs/wireframes/editor-5.html
 create mode 100644 docs/wireframes/editor-6.html
 create mode 100644 docs/wireframes/editor-7.html
 create mode 100644 docs/wireframes/featured.html
 create mode 100644 docs/wireframes/follow-login.html
 create mode 100644 docs/wireframes/following.html
 create mode 100644 docs/wireframes/home.html
 create mode 100644 docs/wireframes/index.html
 create mode 100644 docs/wireframes/industries-detail.html
 create mode 100644 docs/wireframes/industries.html
 create mode 100644 docs/wireframes/locations-detail.html
 create mode 100644 docs/wireframes/locations.html
 create mode 100644 docs/wireframes/login.html
 create mode 100644 docs/wireframes/newsroom.html
 create mode 100644 docs/wireframes/operations.html
 create mode 100644 docs/wireframes/pending.html
 create mode 100644 docs/wireframes/preferences.html
 create mode 100644 docs/wireframes/publisher-login.html
 create mode 100644 docs/wireframes/queue.html
 create mode 100644 docs/wireframes/reader.html
 create mode 100644 docs/wireframes/readers.html
 create mode 100644 docs/wireframes/receipt.html
 create mode 100644 docs/wireframes/register.html
 create mode 100644 docs/wireframes/resumed.html
 create mode 100644 docs/wireframes/review.html
 create mode 100644 docs/wireframes/saved-empty.html
 create mode 100644 docs/wireframes/saved.html
 create mode 100644 docs/wireframes/search.html
 create mode 100644 docs/wireframes/submitted.html
 create mode 100644 docs/wireframes/verify.html
 rename eslint.config.mjs => frontend/eslint.config.mjs (100%)
 rename html-to-jsx.js => frontend/html-to-jsx.js (100%)
 rename next.config.ts => frontend/next.config.ts (100%)
 rename package-lock.json => frontend/package-lock.json (100%)
 rename package.json => frontend/package.json (100%)
 rename postcss.config.mjs => frontend/postcss.config.mjs (100%)
 rename {public => frontend/public}/assets/agri_tech.png (100%)
 rename {public => frontend/public}/assets/auckland-hero.png (100%)
 rename {public => frontend/public}/assets/biotech_dunedin.png (100%)
 rename {public => frontend/public}/assets/favicon.png (100%)
 rename {public => frontend/public}/assets/fintech_hero.png (100%)
 rename {public => frontend/public}/assets/logo-tpr-1.png (100%)
 rename {public => frontend/public}/assets/logo-tpr-3.png (100%)
 rename {public => frontend/public}/assets/logo-tpr.png (100%)
 rename {public => frontend/public}/assets/press-release-logo.png (100%)
 rename {public => frontend/public}/assets/press-release-mark.png (100%)
 rename {public => frontend/public}/assets/saas_funding.png (100%)
 rename {public => frontend/public}/assets/sustainable_packaging.png (100%)
 rename {public => frontend/public}/file.svg (100%)
 rename {public => frontend/public}/globe.svg (100%)
 rename {public => frontend/public}/next.svg (100%)
 rename {public => frontend/public}/vercel.svg (100%)
 rename {public => frontend/public}/window.svg (100%)
 rename {src => frontend/src}/app/article/article.css (100%)
 rename {src => frontend/src}/app/article/page.tsx (100%)
 rename {src => frontend/src}/app/contact/layout.tsx (100%)
 rename {src => frontend/src}/app/contact/page.tsx (100%)
 rename {src => frontend/src}/app/editorial-guidelines/layout.tsx (100%)
 rename {src => frontend/src}/app/editorial-guidelines/page.tsx (100%)
 rename {src => frontend/src}/app/faqs/faqs.css (100%)
 rename {src => frontend/src}/app/faqs/layout.tsx (100%)
 rename {src => frontend/src}/app/faqs/page.tsx (100%)
 rename {src => frontend/src}/app/favicon.ico (100%)
 rename {src => frontend/src}/app/featured/layout.tsx (100%)
 rename {src => frontend/src}/app/featured/page.tsx (100%)
 rename {src => frontend/src}/app/globals.css (100%)
 rename {src => frontend/src}/app/how-it-works/how-it-works.css (100%)
 rename {src => frontend/src}/app/how-it-works/layout.tsx (100%)
 rename {src => frontend/src}/app/how-it-works/page.tsx (100%)
 rename {src => frontend/src}/app/industries/layout.tsx (100%)
 rename {src => frontend/src}/app/industries/page.tsx (100%)
 rename {src => frontend/src}/app/layout.tsx (100%)
 rename {src => frontend/src}/app/locations/layout.tsx (100%)
 rename {src => frontend/src}/app/locations/page.tsx (100%)
 rename {src => frontend/src}/app/page.tsx (100%)
 rename {src => frontend/src}/app/press-releases/layout.tsx (100%)
 rename {src => frontend/src}/app/press-releases/page.tsx (100%)
 rename {src => frontend/src}/app/pricing/layout.tsx (100%)
 rename {src => frontend/src}/app/pricing/page.tsx (100%)
 rename {src => frontend/src}/app/pricing/pricing.css (100%)
 rename {src => frontend/src}/app/privacy/page.tsx (100%)
 rename {src => frontend/src}/app/template.css (100%)
 rename {src => frontend/src}/app/terms/page.tsx (100%)
 rename {src => frontend/src}/app/why-us/layout.tsx (100%)
 rename {src => frontend/src}/app/why-us/page.tsx (100%)
 rename {src => frontend/src}/app/why-us/why-us.css (100%)
 rename {src => frontend/src}/components/Footer.tsx (100%)
 rename {src => frontend/src}/components/Header.tsx (100%)
 rename tsconfig.json => frontend/tsconfig.json (100%)

> git diff main:package-lock.json HEAD:frontend/package-lock.json

> git diff main:package.json HEAD:frontend/package.json

> git status
On branch phase-2/monorepo-move
nothing to commit, working tree clean

> git diff --exit-code 7a52054 -- .idea docs/wireframes
```

## Backend command outputs

Each result below comes from the local scaffold with a pinned client, on the named Compose project. Database tests additionally created and removed a separate empty database. No flags skipped tests.

### Typecheck

Exit 0.

```text
> press-release-backend@0.1.0 typecheck
> npm run db:generate && tsc --noEmit


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 57ms
```

### Lint

Exit 0.

```text
> press-release-backend@0.1.0 lint
> eslint . --max-warnings 0
```

### Build

Exit 0.

```text
> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 60ms
```

### Migration replay (first output line counts tables before migration)

Exit 0.

```text
0

> press-release-backend@0.1.0 db:migrate:deploy
> prisma migrate deploy

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "press_release", schema "public" at "127.0.0.1:55432"

1 migration found in prisma/migrations

Applying migration `202612070001_reference_data`

The following migration(s) have been applied:

migrations/
  └─ 202612070001_reference_data/
    └─ migration.sql

All migrations have been successfully applied.

> press-release-backend@0.1.0 db:migrate:deploy
> prisma migrate deploy

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "press_release", schema "public" at "127.0.0.1:55432"

1 migration found in prisma/migrations


No pending migrations to apply.
```

### Seed and row counts

Exit 0.

```text
> press-release-backend@0.1.0 db:seed
> node dist/seed.js

 regions | industries
---------+------------
      16 |          2
(1 row)


> press-release-backend@0.1.0 db:seed
> node dist/seed.js

 regions | industries
---------+------------
      16 |          2
(1 row)
```

### Unit tests

Exit 0.

```text
> press-release-backend@0.1.0 pretest
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 38ms


> press-release-backend@0.1.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.spec.cjs

(node:26340) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Snapshots:   0 total
Time:        0.204 s
Ran all test suites.
```

### End-to-end tests

Exit 0.

```text
> press-release-backend@0.1.0 pretest:e2e
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 46ms


> press-release-backend@0.1.0 test:e2e
> node node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.e2e.cjs

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Snapshots:   0 total
Time:        8.517 s
Ran all test suites.
```

### Built API and CORS

Exit 0.

```text
DB up /health 200 {"status":"ok"} Cache-Control=no-store
DB up /health/ready 200 {"status":"ok"} Cache-Control=no-store
OPTIONS http://localhost:3000 HTTP 204 Allow-Origin=http://localhost:3000 Allow-Credentials=true
OPTIONS http://denied.invalid HTTP 404 Allow-Origin=(absent) Allow-Credentials=(absent)
 Container tpr_phase2b-postgres-1 Stopping
 Container tpr_phase2b-postgres-1 Stopped
DB down /health 200 {"status":"ok"} Cache-Control=no-store
DB down /health/ready 503 {"status":"degraded"} Cache-Control=no-store
```

## Dependency audit

Queried the public npm registry on 7 December 2026 using npm.cmd audit --offline=false --json. No fixes ran. Both audits exited 1.

| Lockfile | Low | Moderate | High | Critical | Total |
|---|---:|---:|---:|---:|---:|
| Backend | 0 | 24 | 5 | 0 | 29 |
| Frontend | 0 | 8 | 8 | 2 | 18 |

Backend high package findings were @nestjs/cli, minimatch, prisma, @prisma/config and effect. Audit attributes the two direct tool findings to their affected descendants. The relevant installed paths from npm.cmd ls are below. In particular, multiple test and lint tools also reach minimatch. Findings and counts are per package and can include inherited advisories.

```text
press-release-backend@0.1.0 D:\Aditya Digital Neighbour\The-Press-Release\backend
├─┬ @nestjs/cli@12.0.12
│ └── minimatch@11.0.5
├─┬ @prisma/client@7.10.1
│ └── prisma@7.10.1 deduped
├─┬ eslint@10.14.0
│ ├─┬ @eslint/config-array@0.23.7
│ │ └── minimatch@11.0.5 deduped
│ └── minimatch@10.2.6
├─┬ jest@30.5.2
│ └─┬ @jest/core@30.5.2
│   ├─┬ @jest/reporters@30.5.2
│   │ └─┬ glob@13.0.7
│   │   └── minimatch@10.2.6
│   └─┬ @jest/transform@30.5.2
│     └─┬ babel-plugin-istanbul@8.0.0
│       └─┬ test-exclude@7.0.2
│         ├─┬ glob@10.5.0
│         │ └── minimatch@9.0.9
│         └── minimatch@10.2.6
├─┬ prisma@7.10.1
│ └─┬ @prisma/config@7.10.1
│   └── effect@3.20.0
└─┬ typescript-eslint@8.72.1
  └─┬ @typescript-eslint/typescript-estree@8.72.1
    └── minimatch@10.2.6
```

## Region names

The archived values and the 16 labels in the Stats NZ 2023 Census regional map match, including Manawatū-Whanganui and Hawke's Bay. The order differs and has no effect on the natural keys. Stats NZ classifications may append “Region” and include a separate “Area Outside Region” category. The seed uses short names and excludes that category. Checked 7 December 2026. [Stats NZ census regional map](https://www.stats.govt.nz/assets/Uploads/2023-Census-Your-Place-Your-Data-Online-session-presentation.pdf) · [Stats NZ geographic standard](https://www.stats.govt.nz/assets/Methods/Statistical-standard-for-geographic-areas-2023/Statistical-standard-for-geographic-areas-2023.pdf)

## Scope of verification

Observed only local service behaviour. The Jest unit run emits Node's experimental VM modules warning. The two frontend installations reported install-script policy notices. No production account or deployment was involved.

## Credential scan

Scanned all tracked and non-ignored candidate files for the exact generated local Compose password and common private-key, live payment, GitHub and AWS key signatures. No matching values were printed. This check is limited to those patterns. Git separately confirmed that backend/.env is ignored.

```text
Tracked and non-ignored candidate files scanned: 154
Matches for generated local password or tested credential signatures: 0
Unexpected paths: []
```
