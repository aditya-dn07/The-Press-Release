# Prisma and Effect · production reachability

**Verdict, 9 December 2026. The affected operation was not reachable through the API paths exercised at 5d5092b.** The built server loaded neither @prisma/config nor effect at startup, on liveness, or while checking an unavailable database. Prisma CLI validation loaded both packages. Whether any CLI operation evaluates an affected schema on untrusted input remains **unknown**. The three high production-audit rows remain open.

## What the advisory covers

The Effect schema decoder can consume excessive CPU when processing an input against certain template-literal schemas containing multiple variable string spans. Presence in a lockfile, importing Effect and actually evaluating a susceptible schema on attacker-controlled input are different claims. The advisory lists effect through 3.22.0 as affected and 3.22.1 as patched. [GitHub reviewed advisory GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), checked 9 December 2026.

Clean installation from the backend lockfile, npm.cmd ls prisma @prisma/config effect:

```text
├─┬ @prisma/client@7.10.1
│ └── prisma@7.10.1 deduped
└─┬ prisma@7.10.1
  └─┬ @prisma/config@7.10.1
    └── effect@3.20.0
```

Prisma CLI already appears in devDependencies. npm includes the client peer chain in the production audit. The public npm registry reported 7.10.1 as the latest stable 7.x on the check date; that config package requires exactly 3.20.0. Recheck before promotion. [Prisma registry](https://registry.npmjs.org/prisma) · [Config package metadata](https://registry.npmjs.org/@prisma%2fconfig/7.10.1). The registry web viewer did not return the latest-tag page; the version and pin were independently verified with npm.cmd view.

## Reproducible runtime evidence

Installed and built the unchanged backend in a clean local checkout using Node 24.18.0. Used a fresh preload outside the repo and one distinct trace file per process. The preload records successfully loaded module URLs through the Node synchronous load hook for ESM and CommonJS. Count distinct URLs by package path segment after process exit. [Node module hooks](https://nodejs.org/api/module.html), checked 9 December 2026.

```js
import { registerHooks } from 'node:module'
import { appendFileSync } from 'node:fs'
registerHooks({ load(url, context, next) {
  const result = next(url, context)
  appendFileSync(process.env.TRACE_FILE, url + '\n')
  return result
}})
```

From backend, run npm.cmd ci and npm.cmd run build with a disposable loopback DATABASE_URL. For the API set NODE_ENV=production, a free PORT and FRONTEND_URL=http://localhost:3000. Use a file URL for the preload on Windows. Set TRACE_FILE separately for each invocation.

```text
node --import <preload-file-URL> dist/main.js
GET /health
GET /health/ready
(stop the local process)
node --import <preload-file-URL> node_modules/prisma/build/index.js validate
node --import <preload-file-URL> --input-type=module -e "await import('@prisma/config');await import('effect')"
```

Actual output with the test database address unavailable:

```text
/health 200 {"status":"ok"}
/health/ready 503 {"status":"degraded"}
API unique=855 @prisma/config=0 effect=0 @prisma/client=3
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
The schema at prisma\schema.prisma is valid 🚀
CLI unique=897 @prisma/config=1 effect=361 @prisma/client=0
control unique=1204 @prisma/config=1 effect=722 @prisma/client=0
```

Searched 62 emitted JavaScript and Prisma Client runtime files under backend/dist and backend/node_modules/@prisma/client/runtime for literal imports/requires of either package or Schema.TemplateLiteral. Zero files matched. HealthController takes no request value into its constant SELECT 1. An exhaustive claim about bundled code, the successful DB response branch, future routes or deployment tooling is **unverified**. The Docker Desktop Linux daemon was unavailable locally, so this phase did not trace a successful readiness query. Doc 19 records a prior successful functional check without instrumentation. Repeat traces when adding request parsing or changing the build/runtime boundary.

## Commands and Render build behaviour

| Path | What runs | Implication |
|---|---|---|
| db:generate; typecheck; build | Prisma generate, followed by TypeScript or Nest build as applicable | CLI and configuration must be available while building. V3 §11C separately names generation; the existing build already generates. Avoid redundant generation after validating the selected build command. |
| db:migrate:dev; db:migrate:deploy | Prisma CLI migrations | Development only for migrate dev. Production migrations need the matching locked CLI in one controlled job or pre-deploy environment. |
| db:seed | node dist/seed.js | This script uses compiled application/client code and needs its build output. It does not invoke the CLI itself. Scope seeding explicitly per environment. |
| start:prod | node dist/main.js | Does not generate clients or run migrations on startup. |

**Would a dev-only CLI work on Render?** Normally yes for the build: Render documents its default NODE_ENV=production as runtime-only. npm ci includes dev dependencies unless its effective configuration omits them. A manually set production NODE_ENV or npm omit setting during build changes the result. Make build intent explicit with npm ci --include=dev if approved. A paid eligible service's pre-deploy runs on a separate instance after build; it must receive the locked CLI and schema/migrations from the build artifact. Pruning dev tools before that step, or relying on an on-demand CLI download, defeats this arrangement. Verify the actual staged artifact and command with a disposable DB, or supply an isolated migration job. A declaration change cannot fix this tree because the CLI is already a dev dependency. Actual account settings, plan and staged installation are **unverified**. [Render environment defaults](https://render.com/docs/environment-variables) · [Render deploy stages](https://render.com/docs/deploys) · [npm ci omit/include](https://docs.npmjs.com/cli/v11/commands/npm-ci/), checked 9 December 2026.

## Owner options

1. **Recommended: wait for a compatible Prisma release before production.** Monitor the exact Effect pin and re-audit both dependency scopes. Verify generation, migrations, seed, both health outcomes and the load trace on the candidate. Local identity planning can proceed.
2. Separate build/migration tooling from the serving artifact. Prove the result with a clean production install, dependency inventory, runtime trace and a staged migration. The peer relationship means moving a manifest entry alone is insufficient. This adds artifact ownership and release coordination.
3. If release cannot wait, require a written, time-boxed exception naming the affected lockfile, actual paths, restricted build inputs, risk owner, expiry date, re-test and revocation triggers. No exception has been granted. A new request-controlled schema, new runtime load, exposed build/config input or adviser objection should block rollout pending reassessment. A supported upstream fix should retire the exception.

Product Owner until reassigned owns the decision. No manifest or deployment changes are proposed as part of this evidence collection.
