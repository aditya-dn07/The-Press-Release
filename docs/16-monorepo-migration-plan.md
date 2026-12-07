# Relocating the root frontend

**State B, verified at 6eb767c.** Git tracks `src/`, `public/`, the Next configuration and both npm files at repository root. Neither target directory exists. The package manifest and lock match main. This is a proposed relocation for a later PR. The owner’s tree is the destination; §11A requires verification before the current production project is disturbed.

## Why the frontend moves first

Root tsconfig includes `**/*.ts`, `**/*.tsx` and `**/*.mts`, with only node_modules excluded. A new backend/src file would enter the frontend typecheck under its DOM/bundler/JSX settings. The root lint script runs `eslint`; its flat config loads Next core-web-vitals and TypeScript rules. Ignores cover .next, out, build and next-env.d.ts. In a temporary main install, ESLint resolved **112 configured rule keys** for the hypothetical path `backend/src/example.ts`. No backend source was created. Move the complete frontend first, run checks from its directory, then scaffold the independent backend. This prevents one app's compiler or lint settings from accidentally governing both.

## Proposed move commit

First inventory active Vercel projects, production aliases, branches, current Root Directory, build/ignored-build settings, runtime, environment scopes and last good deployment. Confirm production ownership. Create an isolated migration branch for a staging rehearsal. Preserve file contents in the rename commit. Example PowerShell commands for that future branch:

```powershell
New-Item -ItemType Directory frontend
git mv src public frontend/
git mv package.json package-lock.json frontend/
git mv next.config.ts tsconfig.json eslint.config.mjs postcss.config.mjs frontend/
git mv html-to-jsx.js frontend/
git diff --cached --find-renames --summary
```

The fixed-source HTML converter writes a cwd-relative app file. Preserve it adjacent to the app and leave it dormant during the move. Keep .gitignore, .idea, repository README, AGENTS.md, CLAUDE.md and docs at root. Update developer instructions/README paths in a separately reviewable change. Generated next-env.d.ts, .next, node_modules, local env files and build caches must be regenerated locally or supplied securely; exclude them from the move. Each app has its own manifest and lock, with no root workspace dependency.

| File or surface | Relative path checks after move |
|---|---|
| tsconfig.json | Preserve @/* → ./src/*, Next plugin and .next/types includes. Run compiler from frontend. Backend later owns an independent tsconfig. |
| eslint.config.mjs | Resolve Next presets inside frontend; invoke lint there. Compare diagnostics against the same commit before moving. Backend later supplies its own rules. |
| postcss.config.mjs and styles | Tailwind v4 plugin and CSS imports resolve from frontend. Confirm class discovery, stylesheets, assets, font fetches and responsive layout. |
| next.config.ts, public and src | Config is currently minimal. Keep framework detection, public absolute URLs, app imports, metadata and all 14 route paths working under the relocated root. |
| .gitignore / tools | Expand root-anchored dependencies, build and coverage ignores to both app roots. Retain secret ignores; explicitly permit only placeholder env examples. Review tooling working directories and output paths; check git status after clean installs and builds. |
| Hosting and CI | Set working directory/lockfile per app. Keep shared config and migration changes in applicable build triggers. A missing diff base must trigger a build. |

## Vercel and owner approval

**No live deployment.** After approval for staging, create/configure an isolated staging frontend project on the migration commit, Root Directory `frontend`, framework Next.js, install `npm ci`, build `npm run build`, managed output/start. Confirm the proposed production mapping only after staging passes. Avoid an unnecessary domain cutover.

**Existing live production.** Leave the serving project's root, domain and deployment untouched during rehearsal. Use a separate staging project or equivalently isolated configuration to build the moved tree. Record current deployment ID, alias and settings. Before cutover agree who controls routing and can restore it. Test a candidate with Root Directory `frontend` against the moved commit. After explicit owner approval, promote/switch the domain to that tested candidate or coordinate the live project root change with deployment of that exact commit. Avoid rebuilding an old root-layout commit with the new root. Retain an immediately accessible prior deployment.

**Build decisions.** Start staging with skips disabled. Test Vercel Ignored Build Step and Render root/build filters independently; two lockfiles alone do not prove workspace-based skipping. Vercel's ignored command exits 0 to skip, nonzero to build. Compare the relevant last-deployed revision with the full candidate diff and include shared/deployment config. On uncertain history, build. Render build filter paths are repo-relative. Once roots are active, record actual deployed/skipped status per host for frontend-only, backend-only, docs-only, mixed and shared-config commits. Only enable production skips after results match §11D. Worker filter testing waits for an approved worker.

## Staging evidence required for sign-off

1. Verify rename detection and git history across the move. Compare the two app package blobs against their pre-move blobs. Run `npm.cmd ci`, typecheck, lint and production build in frontend. Compare exits and diagnostics against an equivalent root build, track historical lint and audit debt separately.
2. Request all 14 routes and static assets from the candidate URL; check navigation, fonts, mobile layout, metadata and default/error responses. Confirm the domain, HTTPS, canonical paths and rendering match the intended target. No public URL needs a /frontend prefix.
3. Record staging commit, settings, public smoke results, build logs and previous deployment ID. Once backend exists, verify health, exact origins, cookie forwarding, isolation and independent path filters in both directions. End-to-end staging with auth/data is a PR 2.4 gate, distinct from the frontend-only relocation rehearsal.
4. **Owner approval gate.** Confirm dependency-remediation order, staging evidence, project Root Directory and ignore rules, production presence, cutover authority and rollback owner. Approve relocation/merge before creating backend beside frontend. Production promotion requires its own approval.

**Rollback.** Stop promotion if paths, builds or smoke tests differ unexpectedly. Keep serving the old deployment or route back to its recorded ID. Restore the previous root and ignore settings before rebuilding a root-layout revision. Revert the relocation through a new reviewed commit if needed, then repeat route and asset checks. Layout rollback requires no database change. For later deployments use the independently tested schema recovery process. [Operations](15-environments-and-ops.md) · [Host configuration sources](adr/ADR-007-deployment-and-environments.md)

## Local move executed · Phase 2B

The owner approved a local relocation from 7a52054. The five IDE files stay under version control. The pure-rename commit 1a79ca1 contains 59 renames at 100% similarity and zero changed lines. Commit 2933e41 updates the repository ignores, the README and one literal path in AGENTS.md.

| Original root item | Disposition and reason |
|---|---|
| src/, public/ | Move into frontend/ with the page tree, components and assets intact. |
| package.json, package-lock.json | Move together. Both blobs are identical to main. |
| next.config.ts, tsconfig.json, eslint.config.mjs, postcss.config.mjs | Move. Imports, source globs, aliases and output paths remain relative to the app root. |
| html-to-jsx.js | Move. Tracked. Only the historical audit and migration plan mention it. No script, import or root-level caller depends on its old path. Its output is relative to the app working directory. The converter was never executed. |
| .idea/ | Stay – tracked IDE config, exception approved by owner. The module content root uses $MODULE_DIR$; modules.xml points to the existing .idea module under $PROJECT_DIR$. The VCS mapping and inspection profile have no moved application paths. No stale literal root-relative application paths found. |
| .git/, docs/ | Stay. Repository metadata and documentation belong to the repository root. Standalone wireframes remain outside both application toolchains. |
| .gitignore | Stay. Ignore generated dependency, coverage, Next and build output in application directories. Add backend/dist and permit placeholder .env.example files. |
| README.md | Stay. Add per-directory commands and update the example page path. |
| AGENTS.md, CLAUDE.md | Stay. Only AGENTS.md's literal bundled-guide path changes to frontend/node_modules/next/dist/docs/. CLAUDE.md still imports the root AGENTS.md. |
| .next/, node_modules/, next-env.d.ts | Stay untouched as ignored local artifacts. next-env.d.ts was untracked. Fresh worktrees regenerate dependencies and build output. |

The frontend source and configs have no application environment-variable reads, so no frontend env example was necessary. Consulted the bundled Next.js project-structure guide and the [official project structure reference](https://nextjs.org/docs/app/getting-started/project-structure) on 7 December 2026.

**Owner to verify:** actual Vercel project, staging route and asset smoke tests, Root Directory set to frontend, deploy/skip behaviour including docs-only changes, prior deployment and rollback routing. The local move does not change host settings. Production cutover and merging require separate owner action.
