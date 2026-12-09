# Repository audit · Phase 0

7 December 2026 · branch `main` · commit `d3b77fb` · Windows / PowerShell. The working tree was clean before the audit. Product references are *The Press Release – Website Flow* (one page) and *EIN Functional Development Specification V2.0* (§§1 and 15 for the historical snapshot). This audit covers the local checkout.

## Verified by running a command

| Check | Command or evidence | Result |
|---|---|---|
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` in the checkout | Exit 0, no output. The switch prevents a build-info write. |
| ESLint | `npm.cmd run lint` in the checkout | Exit 1. 35 errors and 25 warnings. Full diagnostics below. |
| Production build | `npm.cmd run build` with existing dependencies in a fresh temporary copy | Exit 0 with Turbopack. All 14 authored pages prerendered. The build can fetch the Google Fonts used by the root layout. |
| Existing tests | `npm.cmd run`, source inventory and filename search for test/spec/runner files | Only dev, build, start and lint scripts. No project test suite, runner configuration or test script found. Zero existing tests available to execute. |
| Runtime and tooling | `node --version`, `npm.cmd --version`, installed package manifests | Node 24.18.0, npm 11.16.0, Next.js 16.2.6, React and React DOM 19.2.4, TypeScript 5.9.3, ESLint 9.39.4, Tailwind CSS 4.3.0. |
| Source inventory (historical observation) | `git ls-tree -r --name-only HEAD`, `rg --files --hidden` excluding dependencies, Git and build output | 14 authored `page.tsx` files. No dynamic path segment, route handler, Pages API directory, schema, migration or project tests found. |
| Duplicates | Case-sensitive comparison of the full `const allArticles = [...];` declarations | Exact match, nine records in each. All six title strings in the home page’s `listLayoutCards` and three of six in `recentNewsCards` also occur in the featured source. |
| Empty links | `rg -n --fixed-strings 'href="#"' src` and parsing every authored prerendered HTML file | 11 literal source sites and **114** rendered bare-hash links across the 14 pages. Zero rendered anchors to `/article` or an article slug. |

**Route count.** The build transcript below enumerates every authored path and its rendering mode. The progress counter reached 17. The prerender manifest also contains the framework’s `/_not-found`, `/_global-error` and the metadata asset `/favicon.ico`. These account for the difference from 14 user-facing pages. No application page has a dynamic segment or request-time rendering in this build.

**Execution boundary.** TypeScript and ESLint were read-only in the checkout. The production copy included current source, config, public assets and the already-installed dependency tree, excluding prior build output. A sandbox pipe restriction interrupted the initial copy before npm could find a manifest. The successful build below ran after the copy completed, with network access and telemetry disabled. No dependency installation or application change was required. The HTML inspection used build output. Browser interaction, deployed behaviour and third-party delivery were outside these checks.

### Type check

```text
> node node_modules/typescript/bin/tsc --noEmit --incremental false
```

No stdout or stderr. Exit 0.

### Lint

Console output below, with alignment whitespace shortened.

```text
> pr-template@0.1.0 lint
> eslint


D:\Aditya Digital Neighbour\The-Press-Release\html-to-jsx.js
  1:12  error  A `require()` style import is forbidden  @typescript-eslint/no-require-imports

D:\Aditya Digital Neighbour\The-Press-Release\src\app\article\page.tsx
  46:159  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  46:173  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  49:21   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  49:29   error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  49:79   error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  49:275  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  63:308  error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\editorial-guidelines\page.tsx
  54:38   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  54:59   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:118  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:133  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:135  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:151  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:156  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:174  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  77:149  error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\featured\page.tsx
    6:37  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
    9:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   28:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  187:82  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\how-it-works\page.tsx
   93:83  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  101:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  137:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

D:\Aditya Digital Neighbour\The-Press-Release\src\app\page.tsx
   75:37  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
   78:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   97:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  111:7   warning  'recentNewsCards' is assigned a value but never used  @typescript-eslint/no-unused-vars
  180:7   warning  'CubeCard' is assigned a value but never used  @typescript-eslint/no-unused-vars
  180:37  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
  183:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  194:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  268:40  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
  280:13  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  295:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  346:40  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
  349:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  376:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  473:17  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  490:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  520:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  638:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  669:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  917:28  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\press-releases\page.tsx
    6:37  error    Unexpected any. Specify a different type  @typescript-eslint/no-explicit-any
    9:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   28:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  187:85  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\privacy\page.tsx
  29:41  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:44  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:47  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:51  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:57  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:60  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities

D:\Aditya Digital Neighbour\The-Press-Release\src\app\why-us\page.tsx
  18:88  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  57:11  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  80:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

D:\Aditya Digital Neighbour\The-Press-Release\src\components\Footer.tsx
  12:15  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

D:\Aditya Digital Neighbour\The-Press-Release\src\components\Header.tsx
  15:11  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  25:15  error    Do not use an `<a>` element to navigate to `/`. Use `<Link />` from `next/link` instead. See: https://nextjs.org/docs/messages/no-html-link-for-pages  @next/next/no-html-link-for-pages

✖ 60 problems (35 errors, 25 warnings)
```

### Production build

```text
> pr-template@0.1.0 build
> next build

▲ Next.js 16.2.6 (Turbopack)

  Creating an optimized production build ...
✓ Compiled successfully in 2.9s
  Running TypeScript ...
  Finished TypeScript in 2.7s ...
  Collecting page data using 11 workers ...
  Generating static pages using 11 workers (0/17) ...
  Generating static pages using 11 workers (4/17) 
  Generating static pages using 11 workers (8/17) 
  Generating static pages using 11 workers (12/17) 
✓ Generating static pages using 11 workers (17/17) in 349ms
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
```

## Observed by reading code

| Location | What exists today |
|---|---|
| Root configuration | npm lockfile, Next.js App Router, strict TypeScript with the `@/*` source alias, default Next config, ESLint flat config with Next web-vitals and TypeScript rules. The version in `package.json` names the prototype `pr-template`. |
| `src/app` | Root layout, page folders, some per-route layouts for metadata and a single hardcoded article. `globals.css` imports Tailwind and defines theme variables. `template.css`, route CSS, utility classes and inline JSX styles coexist. The root layout imports Inter, Playfair Display and JetBrains Mono through `next/font/google`. |
| `src/components`, `public` | Shared Header and Footer, static logos, mock article imagery, icons and scaffold SVGs. Some cards reference remote Unsplash portraits. |
| Other folders/files | `.idea` holds IDE metadata. `node_modules` and `.next/dev` are local dependency/generated output. `html-to-jsx.js` is a one-off converter with a fixed input path and a source-overwriting operation. It was inspected only. |
| Archive, featured and home | `src/app/{featured,press-releases}/page.tsx` each declares its own card and nine-item array and maps the entire array. No curated flag, article destination or functioning page selection. Home keeps its own arrays and inline cards. `/article` renders a different fixed story without a slug lookup. |
| Discovery and navigation | Industries and locations each map 20 hardcoded labels to `#`. Home “View All Featured”, three article links and five repeated footer category links use bare hashes. Header Login uses `#login`. `#submit` reaches a home section offering email contact and has no target on inner pages. Generated HTML also lacks `#benefits` everywhere and `#home` / `#featured` on inner pages. Article Home links to `index.html`. |
| Forms and claims | Contact prevents the default submit and has no delivery handler. Pricing shows fixed offers and `#submit` links. Home, pricing, how-it-works, FAQs, terms and privacy include claims about external reach. FAQs also state review times and package limits. None of those statements establishes a secured channel, approved price, entitlement or service commitment. |
| Persistence and operations (historical observation) | Application source and direct dependencies show no authentication integration, reader/client/admin panel, DB or CMS configuration, server actions, submission service, editorial queue, scheduler, payment processing or delivery/reporting integration. The repo supplies no evidence of an external partner agreement. |

## Differences from specification §§1 and 15

| Baseline item | Re-audit |
|---|---|
| 14 public page routes and partial reader journey | Matches. The §15 table groups terms/privacy. Both have their own static page. Public behaviour remains disconnected. |
| No dynamic route, API route, database/schema, CMS, auth, server actions, submission/review system or tests | Historical observation. Matches the inspected application. Registered-reader scope in V2 is a target. |
| TypeScript passes, ESLint 35 errors and 25 warnings | Exact match. ESLint issues include JSX entities, explicit `any`, a CommonJS import and root navigation. Warnings include unoptimised image elements and unused declarations. |
| No production build was run | **Changed evidence.** This audit ran a clean production build successfully and inspected its generated routes and HTML. |
| Prior 14-page in-memory render, 34 findings (0 critical, 7 high, 22 medium, 5 low) | Historical results. The PDFs provide no itemised 34-finding register or original harness to reproduce that severity tally. Static prerender evidence is available this time. No revised severity counts are asserted. |
| No real-browser, delivery or deployed verification | Same limits here. No additional discrepancy in an independently comparable route or quality count. |

## Source conflicts and open interpretations

- The specification’s closing note (§16) points to §15 for decisions. The decision table is §14. §15 maps the existing routes. The [decision log](02-decision-log.md) follows the labelled table.
- The flow diagram groups “changes requested / rejected” on one feedback branch and allows revision if permitted. §9 makes Changes Requested revisable and Rejected closed, with a *new draft* only if policy permits. Preserve separate states and ask editorial to approve any re-entry rule.
- The diagram links approval to immediate or scheduled publication. §§3, 5 and 9 distinguish approval, due time and successful publication. Use the approved version and require Published for public reads. Approval alone does not expose it.
- §8’s original “Visitor / Reader” row predates the Registered Reader extension. §§3A–3C and the Website Flow distinguish public guest access from private, account-owned records. §8 requires explicit role grants while §3B describes client activation after organisation setup. The authority or delegation for granting that membership remains open.
- The flow shows confirmation and a report at publication. §12 schedules notifications/publishing in Phase 6 and fuller owned/distribution reporting in Phase 8. The plan proposes a minimal factual publication receipt in Phase 6 and leaves reconciliation/exports for Phase 8. Confirm this split.
- §12 asks for package/GST decisions in Phase 0 and places billing implementation in Phase 7. Record an approved deferral if those terms remain open. Stage 1 covers owned-site publishing. External distribution and later optional reader features require separate decisions.

## Dependency baseline · 7 December 2026

Exported commit `d3b77fb` (main) with Git into a temporary directory outside the checkout. Windows Node v24.18.0, npm 11.16.0. There, `npm.cmd ci --no-audit --no-fund` exited 0 (354 packages added). The sandbox defaults to npm offline mode, in which an audit printed `found 0 vulnerabilities`. Repeated with registry access using `npm.cmd audit --offline=false` in that installation; the online report printed `18 vulnerabilities (8 moderate, 8 high, 2 critical)`. Use the online result for this baseline. The JSON lockfile audits of main and the archived commit used the same registry advisory snapshot. Audit exited 1 for findings. No dependency or fix command ran in the project checkout. Registry advisories can change independently of Git.

| Lockfile | Info | Low | Moderate | High | Critical | Total package findings |
|---|---:|---:|---:|---:|---:|---:|
| main | 0 | 0 | 8 | 8 | 2 | 18 |
| archived 324e9b0 | 0 | 0 | 12 | 5 | 2 | 19 |

### High and critical on main

Dependency class comes from the locked paths reachable from the production manifests or dev tools. npm reports severity per package, including inherited advisories. “Normal fix” means the audit returned `fixAvailable: true`. An offered resolution has not been installed or tested.

| Package in lock | Severity | Directness | Scope | npm fix requires a major upgrade? |
|---|---|---|---|---|
| next 16.2.6 | Critical | Direct | Production | No. npm proposes 16.5.0, outside the exact pin. |
| cross-spawn 7.0.6 | Critical | Transitive | Development | No, normal fix. |
| brace-expansion 5.0.6 / 1.1.15 | High | Transitive | Development | No, normal fix. |
| browserslist 4.28.2 | High | Transitive | Development | No, normal fix. |
| js-yaml 4.2.0 | High | Transitive | Development | No, normal fix. |
| nanoid 3.3.12 | High | Transitive | Production | No, normal fix. |
| postcss 8.4.31 / 8.5.15 | High | Transitive | Nested production copy under Next and root development copy | No. npm proposes Next 16.5.0. |
| sharp 0.34.5 | High | Transitive | Optional production dependency | No. npm proposes Next 16.5.0. |
| source-map-js 1.2.1 | High | Transitive | Production | No, normal fix. |
| zod 4.4.3 | High | Transitive | Development | No, normal fix. |

The eight moderate main package findings were `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `@typescript-eslint/type-utils`, `@typescript-eslint/typescript-estree`, `@typescript-eslint/utils`, `baseline-browser-mapping`, `minimatch` and `typescript-eslint`.

**Superseded by V3.** Four additional moderate package findings occur exclusively in the archived Drizzle Kit chain: `drizzle-kit`, `@esbuild-kit/esm-loader`, `@esbuild-kit/core-utils` and `esbuild`. The archived lock still has both main critical findings. Its rewrite drops the findings for nanoid, source-map-js and zod and changes the postcss paths. These differences explain the net increase of one. Neither the archive nor this comparison demonstrates that main is remediated.

Recommend a separately reviewed remediation PR from the supported baseline, before a production rollout. Review the advisory paths, align framework and lint pins, make the minimum justified lockfile changes, repeat full and production-only audits, build and smoke the 14 pages. The owner decides whether it precedes relocation. No automatic fixes were run.

## Layout after move · 7 December 2026

Verified from detached fresh worktrees at 7a52054 (root app) and 2933e41 (frontend/). Windows Node v24.18.0, npm 11.16.0. Dependencies came from each checkout's lockfile. Each verification ran before any backend scaffold.

| Command or check | Before | After |
|---|---|---|
| npm.cmd ci --no-audit --no-fund | Exit 0, added 354 packages | Exit 0, added 354 packages |
| node node_modules/typescript/bin/tsc --noEmit --incremental false | Exit 0, no output | Exit 0, no output |
| npm.cmd run lint | Exit 1, 60 problems (35 errors, 25 warnings) | Exit 1, 60 problems (35 errors, 25 warnings) |
| npm.cmd run build | Exit 0, 17/17 static entries, 14 authored pages | Exit 0, same static routes and counts |
| Next build warnings | None | None. No multiple-lockfile or inferred-workspace-root message. |

Both installs printed the same npm allow-scripts notice for sharp and unrs-resolver. Neither package manifest changed. The frontend compiler program included zero files under repository docs. ESLint's file list contained zero files outside frontend. The package/config/source search found no wireframe build references. The wireframes and five tracked IDE files have empty diffs against the pre-move commit. See the [root inventory](16-monorepo-migration-plan.md).

## Dependency remediation

On 7 December 2026, clean installs at 77a45f4 reproduced the Phase 2B audit. After the four dependency commits through ce708ae, the frontend production audit returned zero findings. The full frontend audit returned one low finding. The full backend audit returned one low, 18 moderate and three high findings. Its production-only audit returned the same three high package findings as before, all attributed to a single advisory on the Effect version pinned through Prisma. Runtime reachability at the current API endpoints is unknown.

Frontend typecheck and production build passed. The build prerendered 17 entries covering 14 authored pages. Frontend ESLint retained its 35 errors and 25 warnings. Backend typecheck, lint, build, 17 unit tests and two end-to-end tests passed. The scoped manifest changes, initial advisory inventory, remaining chains, fresh-worktree verification and decision on the separate main hotfix are recorded in the [Phase 2C triage](20-dependency-triage.md).

## Reader identity baseline · local commit `6ab99d8`

The root prototype observations above are historical. The Nest backend now contains a verified Reader auth core, PostgreSQL sessions and a transactional audit trail. The recorded local build and typecheck passed, lint exited 0, and Jest passed 27 unit and 15 end-to-end tests. Staff MFA and organisation-level access are proposed for 2.2b. [Rollback proof and original run](26-pr-2-2a-verification.md)
