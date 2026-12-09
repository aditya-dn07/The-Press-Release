# Promotion plan · owner review

**Recommended order:** first promote the two-file hotfix from the current root layout. Review V3 reconciliation, the frontend move, the backend scaffold, dependency remediation and this decision pack in that order. A push to a connected production branch can start a deployment. Confirm branch tracking and coordinate the Root Directory change before any production merge. All evidence here is local unless explicitly identified as provider documentation.

## Branch stack

Tips and file counts are from local Git on 9 December 2026. Counts compare each branch with its own base and use rename detection. The tip of this document’s own branch is identified by its ref (git rev-parse phase-2/promotion-pack), avoiding a self-referencing commit hash.

| Branch | Base → reviewed tip | Scope | Principal risk and evidence |
|---|---|---|---|
| hotfix/next-security-main | main d3b77fb → bc2c83b | 2 root npm files, production security backport | Critical Windows serving path on main; deployment exposure unknown. Hotfix verification below and [initial audit](20-dependency-triage.md). |
| phase-2/v3-reconcile | main d3b77fb → 7a52054 | 66 docs files, including Phase 0–1 baseline and V3 design | Historical options and target architecture can be confused. Review [delta](00a-spec-v3-delta.md) and [archive note](18-phase-2a-archive-note.md). The archived experiment is outside the promotion stack. |
| phase-2/monorepo-move | v3-reconcile → e19afd7 | 65 changed paths, frontend renames, root instructions/ignores/README and docs | Build root cutover. [Migration plan](16-monorepo-migration-plan.md) and [before/after evidence](19-phase-2b-verification.md). |
| phase-2/backend-scaffold | monorepo-move → 77a45f4 | 27 files, backend, root README/ignore and docs | Database migration boundary and readiness. [Local tests](19-phase-2b-verification.md) and [operations](15-environments-and-ops.md). |
| phase-2/dependency-remediation | backend-scaffold → 5d5092b | 7 files, four application npm files and three docs | Residual Prisma/tooling risks. [Audits and clean tests](20-dependency-triage.md). |
| phase-2/promotion-pack | dependency-remediation → phase-2/promotion-pack | Decision log and docs 21–23 | Decisions and actual hosted behaviour remain with owner. [Runtime trace](22-prisma-advisory-analysis.md) and [identity decision brief](23-pr-2-2-decision-pack.md). |

## Merge method and integration checks

Open each draft against its immediate parent for review, with the hotfix targeting main. After parent promotion retarget or update each child against the integrated base and inspect the effective diff before promotion. Use a merge commit for the hotfix (or fast-forward where permitted) to keep its tested commit identifiable. Use merge commits for reconciliation, relocation, scaffold and remediation to preserve stacked ancestry and review evidence. Squashing the move would preserve the final tree but remove the isolated 1a79ca1 rename commit from main’s direct history. It would also complicate review of descendants. **Keep the rename commit.** Squashing the final docs-only leaf is reasonable once there are no dependent branches.

The trial exercised the complete remediation tip, not each intermediate production merge. For the actual move, confirm that frontend/package*.json inherit the hotfix, that the root npm files disappear, and that no older frontend version goes live between promotions. At the final stack tip, compare both frontend npm blobs with the reviewed remediation pair. A conflict in a later changed base requires a fresh trial. Resolve a manifest conflict by retaining the reviewed application dependencies at frontend/package.json. Resolve a lock conflict by retaining the matching reviewed frontend lock for that stage, then run npm ci/build/audit and compare versions. Do not concatenate locks or recreate root duplicates.

## Draft PR text

Each entry below is ready to paste as a title and body. Owner checkboxes are approval gates.

### Backport the Next.js production security fixes to main

Update the existing root manifest and lock to the exact Phase 2C group A blobs. This release keeps the root layout, application source and existing lint configuration. The clean install, typecheck, 17-entry build, route probes and production audit are recorded below. One moderate production finding remains. For rollback, route to a known-good compatible deployment; reverting this patch restores a critical advisory and requires explicit risk acceptance.

- [ ] Confirm live branch and serving mode, review both blobs, verify the preview and approve promotion separately.

### Reconcile the platform design with specification V3

Record the baseline, target monorepo, NestJS API, Prisma model and outstanding owner decisions. The diff against main at review is documentation only. Compare the V3 delta with the archive note and audit. Roll back via a reviewed documentation revert.

- [ ] Accept V3 as the design baseline and keep superseded Drizzle code out of the merge.

### Move the Next.js application into frontend

Relocate the application and its npm files, then adjust root ignores, literal development paths and the README. Page source content and public URLs are preserved by the pure-rename commit. Clean-worktree checks in doc 19 show the same 14 pages and lint baseline. To roll back, restore the compatible previous deployment and its build root, then revert the move after accounting for any dependent merges.

- [ ] Preserve rename history, carry the hotfix through the rename, and approve the separate-project cutover checklist below.

### Scaffold the NestJS API and Prisma reference data

Add backend configuration, migrations for Region and Industry, idempotent reference seeding, liveness/readiness and local tests. Scope is reference data; authentication belongs to PR 2.2. Doc 19 records tests, migrations twice, seed twice, outage and CORS checks. Roll back the application to a schema-compatible artifact; any database recovery requires a separately verified recovery plan.

- [ ] Review SQL, environment isolation and readiness. Authorize any hosted migration or deployment separately.

### Remediate frontend and backend dependencies

Apply the reviewed production and tooling repairs and record remaining package findings. All application behaviour checks ran in clean worktrees. See doc 20 for the per-advisory inventory, 14 routes and backend test evidence. Revert a failing group only after reviewing the vulnerabilities that would return; retain the main security backport through the relocation.

- [ ] Review the full/production audit split and assign the remaining Prisma risk to an owner.

### Prepare promotion and identity decisions

Add the promotion runbook, local hotfix evidence, Prisma reachability analysis and PR 2.2 decision briefs. This branch changes only docs. Compare the branch to dependency-remediation and review the runtime/CLI control trace. Revert or amend the decision record if assumptions change.

- [ ] Record domain, plan, identity and staff recovery decisions before accepting PR 2.2 scope.

## Vercel owner checklist

1. **Before a push**, inventory any live custom domain, its current deployment ID and Git SHA, linked repo, production branch, preview rules, automatic promotion, plan and rollback eligibility. Record the existing Root Directory, framework, Node major, install/build/output settings, ignored-build command and environment scopes without recording secret values. Determine whether main serves traffic. An eligible Git push normally triggers a deployment: non-production branches get previews and the tracked production branch targets production, subject to project settings and build skips. [Vercel Git integration](https://vercel.com/docs/git)
2. Test the hotfix using the existing root, Next.js preset and app lock. Verify the production alias points at the intended hotfix SHA before changing project layout. Record last-known-good deployment. Do not infer hosted Node configuration from the Windows test with Node 24.18.0. Compare supported Node major, project setting and any manifest engines constraint; record the actual build-log version. [Node settings](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
3. **Separate test project first.** Use phase-2/monorepo-move with Root Directory `frontend`, Next.js framework preset, npm ci, npm run build, framework-managed output. Isolate it from production domains, secrets and data. Compare against the root baseline and repeat on the hotfix-integrated candidate. Only expose NEXT_PUBLIC_API_URL when needed; it must point to the correct environment. Backend secrets belong exclusively to the backend. [Build and Root Directory settings](https://vercel.com/docs/builds/configure-a-build)
4. Initially permit builds. Review Ignored Build Step exit semantics (0 skips, 1 continues); test frontend-only, backend-only, docs-only, mixed and shared-config commits plus missing diff base. An unavailable comparison should build. Record deployments or skip evidence for each before depending on filters. Confirm preview and production variable scopes independently. [Ignored Build Step](https://vercel.com/kb/guide/how-do-i-use-the-ignored-build-step-field-on-vercel) · [Environments](https://vercel.com/docs/deployments/environments)
5. Compare all 14 routes below for 200 and title, check CSS, fonts, images, JS assets and favicon response/content type. Compare render, assets and build warnings with the baseline, including workspace-root/lockfile warnings. Check the public URL after promotion. Keep site publishing on the owned website only.
6. **Live project:** changing Root Directory applies to subsequent deployments. The already-served deployment keeps serving; a new build of an old main SHA with no frontend directory cannot build from that root. Conversely a moved SHA built at the old root lacks the root manifest. Coordinate the change with a controlled promotion/freeze or switch routing to an already verified deployment/project. Never depend on winning a settings-versus-push race. **No live project:** configure the new root against a branch that actually contains it, verify in staging and approve first production routing separately.
7. **Rollback:** keep the prior deployment ID and original settings. Use the eligible previous deployment to restore traffic, confirm its routes/assets and inspect auto-promotion state before further merges. Restore the corresponding build root/variables for subsequent builds and reconcile Git before redeploying. A rollback of traffic does not restore project settings or DB state. [Instant Rollback](https://vercel.com/docs/instant-rollback)

Platform documentation checked **9 December 2026**. No hosted settings or deployments were inspected. Historical state B in doc 16 and ADR-007 describes the earlier base. The move is present locally at e19afd7; hosted cutover remains unverified.

## Post-merge local cleanup and PR 2.4 proposals

After checking the merged tree, stop local processes and inspect git status and git check-ignore. Remove stale **ignored local** root next-env.d.ts, node_modules and .next only after confirming their paths and that the frontend install/build succeeds. Refresh IDE project roots, source/exclusion paths, npm scripts and run configurations to use frontend/ and backend/. The five tracked IDE files are an owner-approved exception; propose any tracked settings change separately.

For PR 2.4, propose isolated lockfile installs, typecheck, lint and build for both apps; frontend route smoke tests; backend unit/e2e with disposable PostgreSQL plus migrations, seed and health checks. Fail on backend lint. Compare frontend lint diagnostics with the recorded baseline until its backlog is cleared; fail on regressions. Run full audits for visibility and gate high/critical production findings on resolution or an owner-approved, expiring exception. Treat registry failure as inconclusive. Require PR review, required CI checks and protection against direct pushes to production; review npm locks, migrations and security-sensitive changes with named owners. No CI, branch protection or hosting settings were changed.

## Hotfix evidence · clean checkout of bc2c83b

Group A is 86b6a8b. On the root-based main checkout, used its reviewed lock as the transitive resolution input to npm.cmd install --save-exact next@16.4.5 --package-lock-only --no-audit --no-fund. Git blob identity after npm completed proves that the two files match group A exactly; no subsequent lint or dependency-remediation updates entered the hotfix. Git blob IDs for root package.json and package-lock.json are respectively 398e3b315e27cfcc9ae59276c2998c363ffe4189 and 83165170f42f50ca37a37a015a7d775bf05c763a.

| npm.cmd audit --omit=dev | Low | Moderate | High | Critical |
|---|---:|---:|---:|---:|
| main d3b77fb | 0 | 1 | 4 | 1 |
| hotfix bc2c83b | 0 | 1 | 0 | 0 |

Both production audits returned findings. The remaining moderate package is baseline-browser-mapping. Its later fix is outside group A. The hotfix is intentionally narrower than doc 20’s final remediation branch. The full install audit also counted 13 findings across all dependencies (8 moderate, 4 high, 1 critical); the Windows cross-spawn tooling fix is on the stack. Sources checked against online npm audit and the two lockfiles on 9 December 2026. [Next.js registry entry](https://registry.npmjs.org/next/16.4.5) · [Prior advisory inventory and primary-source links](20-dependency-triage.md).

Clean checkout verification, Windows Node 24.18.0/npm 11.16.0:

```text
$ npm.cmd ci
added 353 packages, and audited 354 packages in 2m
13 vulnerabilities (8 moderate, 4 high, 1 critical)
exit 0
$ node node_modules/typescript/bin/tsc --noEmit --incremental false
exit 0 (no diagnostics)
$ npm.cmd run lint
✖ 60 problems (35 errors, 25 warnings)
exit 1
$ npm.cmd run build
> pr-template@0.1.0 build
> next build

▲ Next.js 16.4.5 (Turbopack)
✓ Running next.config.ts took 1038ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.9s
  Running TypeScript ...
  Finished TypeScript in 4.3s ...
  Collecting page data using 11 workers ...
  Generating static pages using 11 workers (0/17) ...
  Generating static pages using 11 workers (4/17)
  Generating static pages using 11 workers (8/17)
  Generating static pages using 11 workers (12/17)
✓ Generating static pages using 11 workers (17/17) in 661ms
  Finalizing page optimization ...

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
exit 0
$ npm.cmd ls next sharp postcss nanoid source-map-js
pr-template@0.1.0 C:\Users\Aditya\.codex\worktrees\phase2d-verify\The-Press-Release
├─┬ @tailwindcss/postcss@4.3.0
│ ├─┬ @tailwindcss/node@4.3.0
│ │ └── source-map-js@1.2.2
│ └─┬ postcss@8.5.23
│   ├── nanoid@3.3.18
│   └── source-map-js@1.2.2 deduped
└─┬ next@16.4.5
  ├── postcss@8.5.23 deduped
  └── sharp@0.35.5
```

Production-server GET results (HTTP status, path and the title read from that HTML response; these are existing site titles):

```text
200 / | Top New Zealand Press Release Distribution Service Agency
200 /article | Top New Zealand Press Release Distribution Service Agency
200 /contact | Contact The Press Release | Customer Support &amp; Sales
200 /editorial-guidelines | Editorial Guidelines | The Press Release
200 /faqs | Press Release Distribution FAQs | The Press Release
200 /featured | Featured Press Releases New Zealand | The Press Release
200 /how-it-works | How Press Release Distribution Works | The Press Release
200 /industries | Press Release Distribution By Industry | The Press Release
200 /locations | Press Release Distribution By Locations | The Press Release
200 /press-releases | All Press Releases New Zealand | The Press Release
200 /pricing | Press Release Distribution Pricing | The Press Release
200 /privacy | Top New Zealand Press Release Distribution Service Agency
200 /terms | Top New Zealand Press Release Distribution Service Agency
200 /why-us | Why Choose The Press Release | Trusted PR Distribution
```

### Trial merge and abort

Ran git merge --no-commit --no-ff hotfix/next-security-main with phase-2/dependency-remediation checked out in a separate worktree. Before abort, git status --short and git ls-files -u both produced empty output: no unresolved entries or content differences. The merge SHA printed below came from git rev-parse MERGE_HEAD. No merge commit was made.

```text
## phase-2/dependency-remediation
Auto-merging frontend/package-lock.json
Automatic merge went well; stopped before committing as requested
merge exit 0
bc2c83b5c18d3c4f9bc86913a3c79b9c48b57a2e
On branch phase-2/dependency-remediation
nothing to commit, working tree clean
5d5092b
```

Hotfix first delivers the production fix against the layout already on main, independently of the stack’s hosting and identity decisions. This one successful trial does not establish what a future changed base or squash history will do.
