# Dependency triage · Phase 2C

## Baseline before package changes

7 December 2026. Two app-local clean npm ci installs at 77a45f4 in a detached worktree. Ran npm.cmd audit, audit --omit=dev and both JSON variants with online registry access. All four audit modes returned findings. Compared the old main:package-lock.json to HEAD:frontend/package-lock.json: identical Git blob 1ca5899b91cb710bf76c85c4a81cc49dec81909f. Main has no backend manifest. Counts refer to npm package findings; several rows can inherit one advisory.

| Lockfile/scope | Low | Moderate | High | Critical |
|---|---:|---:|---:|---:|
| frontend / full | 0 | 8 | 8 | 2 |
| frontend / omit dev | 0 | 1 | 4 | 1 |
| backend / full | 0 | 24 | 5 | 0 |
| backend / omit dev | 0 | 0 | 3 | 0 |

**Production critical exposure.** Yes under the repository’s supported Windows production-server invocation. The locked Next App Router server, default configuration and Windows filesystem meet the published conditions for GHSA-p293-qw3h-jr36. The project prerenders 14 authored pages but still runs a server with next start. No active attack test was performed. The live deployment OS, exposure and serving mode are unknown. Recommend a separate reviewed hotfix from main for any serving main deployment; verify its actual exposure and do not wait for the monorepo merge. [GitHub advisory](https://github.com/advisories/GHSA-p293-qw3h-jr36)

Cross-spawn is the other frontend critical package, in Windows development/lint tooling. No production dependency path appears in the omit-dev report. Of 15 critical/high package rows across both locks, one has affirmative production reachability on the stated platform. The other 14 have no confirmed affected production call path; this includes unknowns. All 10 frontend critical/high rows exist on main. Of the five backend rows, minimatch overlaps a main package/advisory but its criticality and installed variants differ. The backend-specific high findings are absent as high package rows on main.

**Install policy.** npm named sharp (install) and unrs-resolver (postinstall) on frontend. Backend notices named prisma (preinstall), @parcel/watcher (install) and @prisma/engines (postinstall). npm described these as scripts not yet covered by allowScripts and suggested reviewing pending approvals. No policy settings were changed.

## Reading the inventory

Each path is a resolved chain from a direct dependency. Multiple installed copies have separate paths. For inherited findings the advisory IDs resolve to the child advisory, not a new CVE on the parent. Prod means included by the online omit-dev audit, which can include optional/peer installs. Main presence is compared by package and advisory. Floors are the first published non-deprecated stable version above each installed copy outside npm’s affected range; an incompatible parent range can still prevent that upgrade. Registry release dates and GitHub/npm advisory data checked 7 December 2026.

### frontend · Critical and high

| Package / severity / scope | Locked chain(s) | Affected range → first outside range (release date and change) | Advisory references | Main today | Plausible affected path |
|---|---|---|---|---|---|
| brace-expansion / high / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/typescript-estree@8.60.0 → minimatch@10.2.5 → brace-expansion@5.0.6<br>eslint@9.39.4 → minimatch@3.1.5 → brace-expansion@1.1.15 | <=1.1.20 &#124;&#124; 3.0.0 - 5.0.11<br>5.0.6 → 5.0.12 (2026-09-14, patch)<br>1.1.15 → 1.1.21 (2026-09-14, patch) | [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg) [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895) [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| browserslist / high / transitive / development | eslint-config-next@16.2.6 → eslint-plugin-react-hooks@7.1.1 → @babel/core@7.29.7 → @babel/helper-compilation-targets@7.29.7 → browserslist@4.28.2 | <=4.28.6<br>4.28.2 → 4.28.7 (2026-07-21, patch) | [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| cross-spawn / critical / transitive / development | eslint@9.39.4 → cross-spawn@7.0.6 | 7.0.0 - 7.1.0<br>7.0.6 → 7.1.1 (2026-11-28, minor) | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| js-yaml / high / transitive / development | eslint@9.39.4 → @eslint/eslintrc@3.3.5 → js-yaml@4.2.0 | 4.0.0 - 4.3.1<br>4.2.0 → 4.3.2 (2026-08-26, minor) | [GHSA-52cp-r559-cp3m](https://github.com/advisories/GHSA-52cp-r559-cp3m) [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj) [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| nanoid / high / transitive / production | next@16.2.6 → postcss@8.4.31 → nanoid@3.3.12 | <=3.3.17<br>3.3.12 → 3.3.18 (2026-08-07, patch) | [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) | Yes | Unknown at runtime. Present in the production tree. Repository CSS and build configuration are locally authored; no user CSS or source-map ingestion found. |
| next / critical / direct / production | next@16.2.6 | 9.3.4-canary.0 - 16.4.4<br>16.2.6 → 16.4.5 (2026-11-03, minor) | [GHSA-6gpp-xcg3-4w24](https://github.com/advisories/GHSA-6gpp-xcg3-4w24) [GHSA-m99w-x7hq-7vfj](https://github.com/advisories/GHSA-m99w-x7hq-7vfj) [GHSA-89xv-2m56-2m9x](https://github.com/advisories/GHSA-89xv-2m56-2m9x) [GHSA-68g3-v927-f742](https://github.com/advisories/GHSA-68g3-v927-f742) [GHSA-4633-3j49-mh5q](https://github.com/advisories/GHSA-4633-3j49-mh5q) [GHSA-4c39-4ccg-62r3](https://github.com/advisories/GHSA-4c39-4ccg-62r3) [GHSA-p9j2-gv94-2wf4](https://github.com/advisories/GHSA-p9j2-gv94-2wf4) [GHSA-q8wf-6r8g-63ch](https://github.com/advisories/GHSA-q8wf-6r8g-63ch) [GHSA-955p-x3mx-jcvp](https://github.com/advisories/GHSA-955p-x3mx-jcvp) [GHSA-p293-qw3h-jr36](https://github.com/advisories/GHSA-p293-qw3h-jr36) [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) [GHSA-vcvr-r3jv-pc5j](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j) [GHSA-4jqv-mc3x-m676](https://github.com/advisories/GHSA-4jqv-mc3x-m676) [GHSA-39w2-rjm5-chcv](https://github.com/advisories/GHSA-39w2-rjm5-chcv) [GHSA-f87g-xv8r-7p7x](https://github.com/advisories/GHSA-f87g-xv8r-7p7x) [GHSA-mcj8-r9mp-w47p](https://github.com/advisories/GHSA-mcj8-r9mp-w47p) [GHSA-cjq9-62q9-8jv4](https://github.com/advisories/GHSA-cjq9-62q9-8jv4) [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw) [GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r) [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr) [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | Yes | Yes for Windows next start without Cache Components. See advisory detail below; live platform unknown. |
| postcss / high / transitive / production | next@16.2.6 → postcss@8.4.31<br>@tailwindcss/postcss@4.3.0 → postcss@8.5.15 | <=8.5.22<br>8.4.31 → 8.5.23 (2026-07-24, minor)<br>8.5.15 → 8.5.23 (2026-07-24, patch) | [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) | Yes | Unknown at runtime. Present in the production tree. Repository CSS and build configuration are locally authored; no user CSS or source-map ingestion found. |
| sharp / high / transitive / production | next@16.2.6 → sharp@0.34.5 | <=0.35.5-rc.1<br>0.34.5 → 0.35.5 (2026-09-27, minor) | [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | Yes | Unknown. Default framework image service can receive requests independently of page markup; eligible untrusted input and decoder conditions unverified. |
| source-map-js / high / transitive / production | next@16.2.6 → postcss@8.4.31 → source-map-js@1.2.1 | 1.0.0 - 1.2.1<br>1.2.1 → 1.2.2 (2026-09-30, patch) | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | Yes | Unknown at runtime. Present in the production tree. Repository CSS and build configuration are locally authored; no user CSS or source-map ingestion found. |
| zod / high / transitive / development | eslint-config-next@16.2.6 → eslint-plugin-react-hooks@7.1.1 → zod@4.4.3 | <4.6.6<br>4.4.3 → 4.6.6 (2026-10-11, minor) | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |

### frontend · Moderate

| Package / severity / scope | Locked chain(s) | Affected range → first outside range (release date and change) | Advisory references | Main today | Plausible affected path |
|---|---|---|---|---|---|
| @typescript-eslint/eslint-plugin / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/eslint-plugin@8.60.0 | 6.16.0 - 8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/parser / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/parser@8.60.0 | 6.16.0 - 8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/type-utils / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/eslint-plugin@8.60.0 → @typescript-eslint/type-utils@8.60.0 | 6.16.0 - 8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/typescript-estree / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/typescript-estree@8.60.0 | 6.16.0 - 8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/utils / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/utils@8.60.0 | 6.16.0 - 8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| baseline-browser-mapping / moderate / transitive / production | next@16.2.6 → baseline-browser-mapping@2.10.33 | >=2.0.0 <2.11.0<br>2.10.33 → 2.11.0 (2026-07-21, minor) | [GHSA-w5vr-8v7q-w6rv](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) | Yes | Unknown at runtime. Present in the production tree. Repository CSS and build configuration are locally authored; no user CSS or source-map ingestion found. |
| minimatch / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 → @typescript-eslint/typescript-estree@8.60.0 → minimatch@10.2.5 | 7.0.0 - 11.0.7<br>10.2.5 → 11.0.8 (2026-11-11, major) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| typescript-eslint / moderate / transitive / development | eslint-config-next@16.2.6 → typescript-eslint@8.60.0 | <=8.72.2<br>8.60.0 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Yes | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |

### backend · Critical and high

| Package / severity / scope | Locked chain(s) | Affected range → first outside range (release date and change) | Advisory references | Main today | Plausible affected path |
|---|---|---|---|---|---|
| @nestjs/cli / high / direct / development | @nestjs/cli@12.0.12 | 12.0.12 - 12.0.13<br>12.0.12 → 12.0.14 (2026-11-20, patch) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @prisma/config / high / transitive / production | prisma@7.10.1 → @prisma/config@7.10.1 | >=6.13.0-dev.1<br>7.10.1 → no later unaffected stable parent verified | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | No | Unknown. CLI/config is installed through the client peer even with dev omitted. No application import of the affected schema constructor found. |
| effect / high / transitive / production | prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0 | <=3.22.0<br>3.20.0 → 3.22.1 (2026-07-30, minor) | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | No | Unknown. CLI/config is installed through the client peer even with dev omitted. No application import of the affected schema constructor found. |
| minimatch / high / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/typescript-estree@8.72.1 → minimatch@10.2.6<br>eslint@10.14.0 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6<br>@nestjs/cli@12.0.12 → minimatch@11.0.5<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | 7.0.0 - 11.0.7<br>10.2.6 → 11.0.8 (2026-11-11, major)<br>11.0.5 → 11.0.8 (2026-11-11, patch)<br>9.0.9 → 11.0.8 (2026-11-11, major) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| prisma / high / direct / production | prisma@7.10.1 | >=6.13.0-dev.1<br>7.10.1 → no later unaffected stable parent verified | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | No | Unknown. CLI/config is installed through the client peer even with dev omitted. No application import of the affected schema constructor found. |

### backend · Moderate

| Package / severity / scope | Locked chain(s) | Affected range → first outside range (release date and change) | Advisory references | Main today | Plausible affected path |
|---|---|---|---|---|---|
| @jest/core / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @jest/expect / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → @jest/expect@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @jest/globals / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/globals@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @jest/reporters / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @jest/transform / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/eslint-plugin / moderate / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/eslint-plugin@8.72.1 | 6.16.0 - 8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/parser / moderate / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/parser@8.72.1 | 6.16.0 - 8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/type-utils / moderate / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/eslint-plugin@8.72.1 → @typescript-eslint/type-utils@8.72.1 | 6.16.0 - 8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/typescript-estree / moderate / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/typescript-estree@8.72.1 | 6.16.0 - 8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| @typescript-eslint/utils / moderate / transitive / development | typescript-eslint@8.72.1 → @typescript-eslint/utils@8.72.1 | 6.16.0 - 8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| babel-jest / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| babel-plugin-istanbul / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 | >=8.0.0<br>8.0.0 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| eslint / moderate / direct / development | eslint@10.14.0 | 10.0.0-alpha.0 - 10.14.0<br>10.14.0 → 10.15.0 (2026-11-13, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| glob / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 | <=14.0.5<br>13.0.7 → 14.0.6 (2026-11-12, major)<br>10.5.0 → 14.0.6 (2026-11-12, major) | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest / moderate / direct / development | jest@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-circus / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-cli / moderate / transitive / development | jest@30.5.2 → jest-cli@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-config / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-resolve-dependencies / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-resolve-dependencies@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-runner / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-runtime / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| jest-snapshot / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → jest-snapshot@30.5.2 | >=30.5.0<br>30.5.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| test-exclude / moderate / transitive / development | jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 | >=7.0.0<br>7.0.2 → no later unaffected stable parent verified | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | No | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |
| typescript-eslint / moderate / direct / development | typescript-eslint@8.72.1 | <=8.72.2<br>8.72.1 → 8.73.0 (2026-11-16, minor) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | Same package; overlapping IDs GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Tooling. Package can run during development/build/tests; untrusted inputs reaching the advisory-specific operation are unknown. |

## Advisory-specific version boundaries

The GitHub Advisory Database links identify the upstream records. Numeric ranges are from the npm advisory response for the installed release lines. Candidate releases below are from the [official npm registry](https://registry.npmjs.org/).

| Package / advisory | Severity and advisory scope | Vulnerable range | First fixed release following the affected locked version |
|---|---|---|---|
| brace-expansion [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) | high · brace-expansion: DoS via exponential-time expansion of consecutive non-expanding {} groups | <1.1.16 | 1.1.16 |
| brace-expansion [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) | high · brace-expansion: DoS via exponential-time expansion of consecutive non-expanding {} groups | >=3.0.0 <5.0.7 | 5.0.7 |
| brace-expansion [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg) | high · brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash | <1.1.17 | 1.1.17 |
| brace-expansion [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg) | high · brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash | >=4.0.0 <5.0.8 | 5.0.8 |
| brace-expansion [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895) | high · brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation | >=4.0.0 <5.0.9 | 5.0.9 |
| brace-expansion [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895) | high · brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation | <1.1.18 | 1.1.18 |
| brace-expansion [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) | moderate · brace-expansion: Quadratic-time expansion of the `{a},b}` rewrite causes CPU denial of service | <1.1.21 | 1.1.21 |
| brace-expansion [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) | moderate · brace-expansion: Quadratic-time expansion of the `{a},b}` rewrite causes CPU denial of service | >=4.0.0 <5.0.12 | 5.0.12 |
| brace-expansion [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) | high · brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion | <1.1.20 | 1.1.20 |
| brace-expansion [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) | high · brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion | >=4.0.0 <5.0.11 | 5.0.11 |
| brace-expansion [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) | high · brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion | <1.1.19 | 1.1.19 |
| brace-expansion [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) | high · brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion | >=4.0.0 <5.0.10 | 5.0.10 |
| browserslist [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) | high · Browserslist: Unbounded memory growth (no cache eviction) via distinct query results, leading to eventual OOM | <=4.28.6 | 4.28.7 |
| browserslist [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g) | high · Browserslist: Uncaught crash / prototype write via untrusted browserslist-stats.json custom stats (normalizeStats) | <=4.28.6 | 4.28.7 |
| cross-spawn [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) | critical · cross-spawn: Command injection on Windows when spawning batch files | >=7.0.0 <7.1.0 | 7.1.0 |
| cross-spawn [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) | high · cross-spawn: Argument injection on Windows via backslashes before a double quote | >=7.0.4 <7.1.0 | 7.1.0 |
| cross-spawn [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | high · cross-spawn: Command injection on Windows when the command is not a plain program name or path | >=7.0.0 <7.1.1 | 7.1.1 |
| js-yaml [GHSA-52cp-r559-cp3m](https://github.com/advisories/GHSA-52cp-r559-cp3m) | high · js-yaml: YAML merge-key chains can force quadratic CPU consumption | >=4.0.0 <4.3.0 | 4.3.0 |
| js-yaml [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj) | high · JS-YAML: Quadratic CPU consumption in !!omap resolution (3.x and 4.x) — CVE-2026-59870 fix not backported | >=4.0.0 <4.3.1 | 4.3.1 |
| js-yaml [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh) | high · js-yaml: maxTotalMergeKeys does not limit CPU use for empty merge sources | >=4.0.0 <4.3.2 | 4.3.2 |
| nanoid [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) | high · nanoid: non-secure generators can loop indefinitely with negative size | <3.3.16 | 3.3.16 |
| nanoid [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) | high · nanoid: custom generators can loop indefinitely when size is zero | <3.3.18 | 3.3.18 |
| next [GHSA-6gpp-xcg3-4w24](https://github.com/advisories/GHSA-6gpp-xcg3-4w24) | high · Next.js: Middleware / Proxy bypass in App Router applications using Turbopack and single locale | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-m99w-x7hq-7vfj](https://github.com/advisories/GHSA-m99w-x7hq-7vfj) | high · Next.js: Denial of Service in App Router using Server Actions | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-89xv-2m56-2m9x](https://github.com/advisories/GHSA-89xv-2m56-2m9x) | high · Next.js: Server-Side Request Forgery in Server Actions on custom servers | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-68g3-v927-f742](https://github.com/advisories/GHSA-68g3-v927-f742) | moderate · Next.js: Cache confusion of response bodies for requests with bodies | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-4633-3j49-mh5q](https://github.com/advisories/GHSA-4633-3j49-mh5q) | moderate · Next.js: Cache confusion of response bodies for requests with bodies containing invalid UTF-8 byte sequences | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-4c39-4ccg-62r3](https://github.com/advisories/GHSA-4c39-4ccg-62r3) | moderate · Next.js: Unbounded Server Action payload in Edge runtime | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-p9j2-gv94-2wf4](https://github.com/advisories/GHSA-p9j2-gv94-2wf4) | high · Next.js: Server-Side Request Forgery in rewrites via attacker-controlled destination hostname | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-q8wf-6r8g-63ch](https://github.com/advisories/GHSA-q8wf-6r8g-63ch) | moderate · Next.js: Denial of Service in the Image Optimization API using SVGs | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-955p-x3mx-jcvp](https://github.com/advisories/GHSA-955p-x3mx-jcvp) | moderate · Next.js: Unauthenticated disclosure of internal Server Function endpoints | >=16.0.0 <16.2.11 | 16.2.11 |
| next [GHSA-p293-qw3h-jr36](https://github.com/advisories/GHSA-p293-qw3h-jr36) | critical · Next.js: Unauthenticated Remote Code Execution on windows-hosted servers | >=16.0.0 <16.3.3 | 16.3.3 |
| next [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) | critical · Next.js: Unauthenticated Remote Code Execution in Image Optimization API when AVIF files are used | >=16.0.0 <16.3.3 | 16.3.3 |
| next [GHSA-vcvr-r3jv-pc5j](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j) | critical · Next.js: Remote Code Execution in next/og ImageResponse | >=16.2.0 <16.3.6 | 16.3.6 |
| next [GHSA-4jqv-mc3x-m676](https://github.com/advisories/GHSA-4jqv-mc3x-m676) | moderate · Next.js has cache poisoning of SSG and ISR pages in self-hosted applications | >=16.0.0 <16.3.8 | 16.3.8 |
| next [GHSA-39w2-rjm5-chcv](https://github.com/advisories/GHSA-39w2-rjm5-chcv) | low · Next.js has information disclosure in development server's Model Context Protocol endpoint | >=16.0.0 <16.3.8 | 16.3.8 |
| next [GHSA-f87g-xv8r-7p7x](https://github.com/advisories/GHSA-f87g-xv8r-7p7x) | moderate · Next.js has information disclosure in App Router metadata image routes via dynamicParams bypass | >=16.0.0 <16.3.8 | 16.3.8 |
| next [GHSA-mcj8-r9mp-w47p](https://github.com/advisories/GHSA-mcj8-r9mp-w47p) | moderate · Next.js has cache poisoning in SSG/ISR rendering that leads to cross-user content substitution and persistent denial of service | >=16.0.0 <16.3.8 | 16.3.8 |
| next [GHSA-cjq9-62q9-8jv4](https://github.com/advisories/GHSA-cjq9-62q9-8jv4) | high · Next.js has Server-Side Request Forgery in Image Optimization | >=16.0.0 <16.3.8 | 16.3.8 |
| next [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw) | critical · Next.js: Unauthenticated Remote Code Execution in Image Optimization API when SVG files are used | >=16.0.0 <=16.4.0 | 16.4.1 |
| next [GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r) | high · Next.js: Denial of Service in App Router using Server Actions | >=16.0.0 <=16.4.0 | 16.4.1 |
| next [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr) | critical · Next.js: Unauthenticated Remote Code Execution in `use cache` functions returning typed arrays | >=16.0.0 <=16.4.0 | 16.4.1 |
| next [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) | moderate · Next.js: Cache leak across root param values in nested 'use cache' functions via delayed inner stream metadata | >=16.2.0 <=16.4.4 | 16.4.5 |
| next [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | moderate · Next.js: SVG rejection bypass in the image optimization | >=16.0.0 <=16.4.4 | 16.4.5 |
| next [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | moderate · Next.js: HttpOnly cookie exposure through internal response header on Next.js Edge runtime routes | >=16.0.0 <=16.4.4 | 16.4.5 |
| next [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) | moderate · Next.js: Cross-client response injection and disclosure in self-hosted Next.js applications forwarding fetched responses | >=16.0.0 <=16.4.4 | 16.4.5 |
| next [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) | moderate · Next.js: Cross-user cache disclosure and poisoning in Next.js use cache with binary arguments | >=16.0.0 <=16.4.4 | 16.4.5 |
| postcss [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) | moderate · PostCSS has XSS via Unescaped </style> in its CSS Stringify Output | <8.5.10 | 8.5.10 |
| postcss [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) | high · PostCSS: Arbitrary file read and information disclosure via attacker-controlled sourceMappingURL in CSS comments | <=8.5.11 | 8.5.12 |
| postcss [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) | moderate · PostCSS: incomplete fix of GHSA-6g55-p6wh-862q — attacker-controlled sourceMappingURL reads arbitrary .map files when `from` is unset | <=8.5.22 | 8.5.23 |
| postcss [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) | high · PostCSS: Path Traversal in Previous Source Map Auto-Loading (sourceMappingURL) leads to Arbitrary .map File Disclosure | <=8.5.17 | 8.5.18 |
| sharp [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) | high · sharp inherited vulnerabilities in libvips: CVE-2026-33327, CVE-2026-33328, CVE-2026-35590, CVE-2026-35591 | <0.35.0 | 0.35.0 |
| sharp [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) | high · sharp: Vulnerabilities in libheif: GHSA-g89c-p67h-r497 and GHSA-2jg2-4ch7-h545 | <0.35.4 | 0.35.4 |
| sharp [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | high · sharp : Vulnerability in librsvg dependency CVE-2026-96889 | <0.35.5 | 0.35.5 |
| source-map-js [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | high · source-map-js allows event-loop denial of service through indexed source-map section offsets | >=1.0.0 <1.2.2 | 1.2.2 |
| zod [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | high · Zod can exhaust memory while validating oversized constrained collections | <4.6.6 | 4.6.6 |
| minimatch [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | moderate · minimatch has potential denial of service via globparts amplification | >=7.0.0 <11.0.1 | 11.0.1 |
| minimatch [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | moderate · minimatch: minimatch.escape() output matches more or less than the literal input | >=7.4.0 <=11.0.7 | 11.0.8 |
| baseline-browser-mapping [GHSA-w5vr-8v7q-w6rv](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) | moderate · baseline-browser-mapping process termination on invalid input causes denial of service | >=2.0.0 <2.11.0 | 2.11.0 |
| minimatch [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) | high · minimatch: Quadratic compile time for long wildcard patterns (regression in 11.0.0 `mergeRows`) | >=11.0.0 <=11.0.6 | 11.0.7 |
| minimatch [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | moderate · minimatch: Global pattern cache retains large expansions, enabling memory exhaustion | >=11.0.3 <=11.0.7 | 11.0.8 |
| effect [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | high · Effect: ReDoS in Schema.TemplateLiteral compiled regex | <=3.22.0 | 3.22.1 |
| glob [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | moderate · Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal | >=9.0.0 <13.0.7 | 13.0.7 |
| glob [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | moderate · Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern` | >=13.0.5 <=14.0.5 | 14.0.6 |
| glob [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | moderate · Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces | <=14.0.5 | 14.0.6 |

## Scope evidence and patch order

The frontend uses an App Router page tree and next/font, a default Next config, ordinary img elements and no repository-defined Server Actions, middleware/proxy, rewrites, next/og ImageResponse or use-cache functions. Those missing prerequisites constrain the corresponding specific advisories. SSG cache behaviour, image-service exposure and image formats depend on the hosting setup and request inputs; reachability remains unknown. No inbound request paths were found to lint YAML, match user-supplied glob patterns or start user-selected commands. The backend serves only liveness and a fixed readiness query. These observations do not prove safety for all transitive callers.

Address the production frontend framework and its dependency graph first. Then review backend Prisma’s pinned effect and Nest CLI/minimatch. Finally address compatible tooling patches and minors. Preserve existing manifest style and compare each group against the app checks. A major, forced resolution, or an unverified change stays open for the owner.

## Remediation outcome · 7 December 2026

| Lockfile | Audit | Before (low / moderate / high / critical) | After (low / moderate / high / critical) |
|---|---|---:|---:|
| frontend | full | 0 / 8 / 8 / 2 | 1 / 0 / 0 / 0 |
| frontend | omit dev | 0 / 1 / 4 / 1 | 0 / 0 / 0 / 0 |
| backend | full | 0 / 24 / 5 / 0 | 1 / 18 / 3 / 0 |
| backend | omit dev | 0 / 0 / 3 / 0 | 0 / 0 / 3 / 0 |

The production-only audit is the evidence for inclusion in a production install; a package being used by build tools does not prove that it is absent from that install. In particular, baseline-browser-mapping appears in the original frontend omit-dev audit, and Prisma’s tooling chain appears in the backend omit-dev audit despite the manifest’s dev declaration. Reachability of the Effect schema operation in the deployed API remains unknown.

### Review groups

1. Frontend production: Next 16.4.5 is the first stable 16.x release outside all advisory ranges in this audit. Its PostCSS 8.5.23 and accepted sharp 0.35.5 cover the bundled paths. Pinned the minimum unaffected nanoid and source-map-js through the lock. Kept React and its renderer unchanged.
2. Backend high: reviewed the production Prisma chain first. @prisma/config requires exactly effect 3.20.0, and the newest stable Prisma 7 release checked is 7.10.1. For tooling, Nest CLI 12.0.14 is the first patched parent and requires exactly minimatch 11.0.9. The nested TypeScript major already used by the CLI did not change.
3. Frontend tooling: took the fixed ranges for Windows process spawning, brace expansion, YAML, browser target processing and validation. Baseline-browser-mapping 2.11.0 and the minimum browser data packages required by the fixed Browserslist were resolved together. Cross-spawn 7.1.1 was published 28 November, nine days before review. Both 7.1.0 and 7.1.1 were released that day. No older release on the installed line fixed the critical advisory; 7.1.1 also addresses the additional high finding. [Cross-spawn release metadata](https://registry.npmjs.org/cross-spawn)
4. Moderate tooling: changed supported parents in their existing major lines. Jest and Prisma were not downgraded. Transitive packages remain transitive: temporary root requests in a disposable checkout selected compatible exact lock entries, then were removed. One nested brace-expansion entry was resolved from its official npm tarball metadata; dependency shape and clean installation were verified. No overrides, resolutions, audit fix, app source edits, lint exceptions or npm policy changes.

### Changed package versions and publication dates

Versions are reported per package/old-new pair; platform-specific optional packages are included. A date is the npm publication date of the new version, checked 7 December 2026. First-party platform binaries follow the selected parent. Other incidental changes follow the supported parent constraints.

| Lock | Package | Before → after | Date |
|---|---|---|---|
| backend | [@angular-devkit/core](https://registry.npmjs.org/%40angular-devkit%2Fcore) | 22.2.6 → 22.2.7 | 2026-11-12 |
| backend | [@angular-devkit/schematics](https://registry.npmjs.org/%40angular-devkit%2Fschematics) | 22.2.6 → 22.2.7 | 2026-11-12 |
| backend | [@angular-devkit/schematics-cli](https://registry.npmjs.org/%40angular-devkit%2Fschematics-cli) | 22.2.6 → 22.2.7 | 2026-11-12 |
| backend | [@nestjs/cli](https://registry.npmjs.org/%40nestjs%2Fcli) | 12.0.12 → 12.0.14 | 2026-11-20 |
| backend | [@typescript-eslint/eslint-plugin](https://registry.npmjs.org/%40typescript-eslint%2Feslint-plugin) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/parser](https://registry.npmjs.org/%40typescript-eslint%2Fparser) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/project-service](https://registry.npmjs.org/%40typescript-eslint%2Fproject-service) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/scope-manager](https://registry.npmjs.org/%40typescript-eslint%2Fscope-manager) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/tsconfig-utils](https://registry.npmjs.org/%40typescript-eslint%2Ftsconfig-utils) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/type-utils](https://registry.npmjs.org/%40typescript-eslint%2Ftype-utils) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/types](https://registry.npmjs.org/%40typescript-eslint%2Ftypes) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/typescript-estree](https://registry.npmjs.org/%40typescript-eslint%2Ftypescript-estree) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/utils](https://registry.npmjs.org/%40typescript-eslint%2Futils) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [@typescript-eslint/visitor-keys](https://registry.npmjs.org/%40typescript-eslint%2Fvisitor-keys) | 8.72.1 → 8.73.0 | 2026-11-16 |
| backend | [commander](https://registry.npmjs.org/commander) | 15.0.0 → 15.1.0 | 2026-11-07 |
| backend | [eslint](https://registry.npmjs.org/eslint) | 10.14.0 → 10.15.0 | 2026-11-13 |
| backend | [minimatch](https://registry.npmjs.org/minimatch) | 11.0.5 → 11.0.9 | 2026-11-16 |
| backend | [typescript-eslint](https://registry.npmjs.org/typescript-eslint) | 8.72.1 → 8.73.0 | 2026-11-16 |
| frontend | [@emnapi/runtime](https://registry.npmjs.org/%40emnapi%2Fruntime) | new → 1.11.3 | 2026-07-25 |
| frontend | [@img/sharp-darwin-arm64](https://registry.npmjs.org/%40img%2Fsharp-darwin-arm64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-darwin-x64](https://registry.npmjs.org/%40img%2Fsharp-darwin-x64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-freebsd-wasm32](https://registry.npmjs.org/%40img%2Fsharp-freebsd-wasm32) | new → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-libvips-darwin-arm64](https://registry.npmjs.org/%40img%2Fsharp-libvips-darwin-arm64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-darwin-x64](https://registry.npmjs.org/%40img%2Fsharp-libvips-darwin-x64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-arm](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-arm) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-arm64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-arm64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-ppc64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-ppc64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-riscv64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-riscv64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-s390x](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-s390x) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linux-x64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linux-x64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linuxmusl-arm64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linuxmusl-arm64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-libvips-linuxmusl-x64](https://registry.npmjs.org/%40img%2Fsharp-libvips-linuxmusl-x64) | 1.2.4 → 1.3.4 | 2026-09-27 |
| frontend | [@img/sharp-linux-arm](https://registry.npmjs.org/%40img%2Fsharp-linux-arm) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linux-arm64](https://registry.npmjs.org/%40img%2Fsharp-linux-arm64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linux-ppc64](https://registry.npmjs.org/%40img%2Fsharp-linux-ppc64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linux-riscv64](https://registry.npmjs.org/%40img%2Fsharp-linux-riscv64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linux-s390x](https://registry.npmjs.org/%40img%2Fsharp-linux-s390x) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linux-x64](https://registry.npmjs.org/%40img%2Fsharp-linux-x64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linuxmusl-arm64](https://registry.npmjs.org/%40img%2Fsharp-linuxmusl-arm64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-linuxmusl-x64](https://registry.npmjs.org/%40img%2Fsharp-linuxmusl-x64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-wasm32](https://registry.npmjs.org/%40img%2Fsharp-wasm32) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-webcontainers-wasm32](https://registry.npmjs.org/%40img%2Fsharp-webcontainers-wasm32) | new → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-win32-arm64](https://registry.npmjs.org/%40img%2Fsharp-win32-arm64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-win32-ia32](https://registry.npmjs.org/%40img%2Fsharp-win32-ia32) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@img/sharp-win32-x64](https://registry.npmjs.org/%40img%2Fsharp-win32-x64) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [@isaacs/nonrecursive-glob-match](https://registry.npmjs.org/%40isaacs%2Fnonrecursive-glob-match) | new → 1.1.0 | 2026-11-05 |
| frontend | [@next/env](https://registry.npmjs.org/%40next%2Fenv) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-darwin-arm64](https://registry.npmjs.org/%40next%2Fswc-darwin-arm64) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-darwin-x64](https://registry.npmjs.org/%40next%2Fswc-darwin-x64) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-linux-arm64-gnu](https://registry.npmjs.org/%40next%2Fswc-linux-arm64-gnu) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-linux-arm64-musl](https://registry.npmjs.org/%40next%2Fswc-linux-arm64-musl) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-linux-x64-gnu](https://registry.npmjs.org/%40next%2Fswc-linux-x64-gnu) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-linux-x64-musl](https://registry.npmjs.org/%40next%2Fswc-linux-x64-musl) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-win32-arm64-msvc](https://registry.npmjs.org/%40next%2Fswc-win32-arm64-msvc) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@next/swc-win32-x64-msvc](https://registry.npmjs.org/%40next%2Fswc-win32-x64-msvc) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [@swc/helpers](https://registry.npmjs.org/%40swc%2Fhelpers) | 0.5.15 → 0.5.23 | 2026-05-27 |
| frontend | [baseline-browser-mapping](https://registry.npmjs.org/baseline-browser-mapping) | 2.10.33 → 2.11.0 | 2026-07-21 |
| frontend | [brace-expansion](https://registry.npmjs.org/brace-expansion) | 5.0.6 → 5.0.12 | 2026-09-14 |
| frontend | [brace-expansion](https://registry.npmjs.org/brace-expansion) | 1.1.15 → 1.1.21 | 2026-09-14 |
| frontend | [browserslist](https://registry.npmjs.org/browserslist) | 4.28.2 → 4.28.7 | 2026-07-21 |
| frontend | [caniuse-lite](https://registry.npmjs.org/caniuse-lite) | 1.0.30001793 → 1.0.30001806 | 2026-07-16 |
| frontend | [cross-spawn](https://registry.npmjs.org/cross-spawn) | 7.0.6 → 7.1.1 | 2026-11-28 |
| frontend | [electron-to-chromium](https://registry.npmjs.org/electron-to-chromium) | 1.5.364 → 1.5.393 | 2026-07-17 |
| frontend | [js-yaml](https://registry.npmjs.org/js-yaml) | 4.2.0 → 4.3.2 | 2026-08-26 |
| frontend | [minimatch](https://registry.npmjs.org/minimatch) | 10.2.5 → 11.0.8 | 2026-11-11 |
| frontend | [nanoid](https://registry.npmjs.org/nanoid) | 3.3.12 → 3.3.18 | 2026-08-07 |
| frontend | [next](https://registry.npmjs.org/next) | 16.2.6 → 16.4.5 | 2026-11-03 |
| frontend | [node-releases](https://registry.npmjs.org/node-releases) | 2.0.46 → 2.0.51 | 2026-07-09 |
| frontend | [postcss](https://registry.npmjs.org/postcss) | 8.5.15 → 8.5.23 | 2026-07-24 |
| frontend | [semver](https://registry.npmjs.org/semver) | 7.8.1 → 7.8.6 | 2026-11-02 |
| frontend | [sharp](https://registry.npmjs.org/sharp) | 0.34.5 → 0.35.5 | 2026-09-27 |
| frontend | [source-map-js](https://registry.npmjs.org/source-map-js) | 1.2.1 → 1.2.2 | 2026-09-30 |
| frontend | [zod](https://registry.npmjs.org/zod) | 4.4.3 → 4.6.6 | 2026-10-11 |

## Remaining findings after verification

Each row is an npm package finding in the final full audit. The path starts at a direct dependency and continues through the affected package to an underlying advisory. Repeated paths indicate inherited findings. Prod designates presence in the final omit-dev report.

| App / package / severity | Scope and resolved paths | Reason and proposed next step | Status |
|---|---|---|---|
| frontend / minimatch / low | Development<br>eslint-config-next@16.2.6 → typescript-eslint@8.73.0 → @typescript-eslint/typescript-estree@8.73.0 → minimatch@11.0.8 | Development matcher used by typescript-eslint. The first unaffected 11.0.x patch is 11.0.10, published 30 November, seven days before review. Defer the low finding under the release-age rule and retest the compatible patch after the review window. [Registry dates](https://registry.npmjs.org/minimatch) [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) | Needs owner approval |
| backend / @jest/core / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / @jest/expect / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / @jest/globals / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/globals@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/globals@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/globals@30.5.2 → @jest/expect@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / @jest/reporters / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / @jest/transform / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / @nestjs/cli / low | Development<br>@nestjs/cli@12.0.14 → minimatch@11.0.9 | Nest CLI 12.0.14 pins minimatch 11.0.9. An upstream CLI update is needed for its low advisory. Matcher 11.0.10 was published 30 November, inside the release-age window. [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) | Needs owner approval |
| backend / @prisma/config / high | Production<br>@prisma/client@7.10.1 → prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0<br>prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0 | Prisma 7.10.1 pins @prisma/config 7.10.1, which pins effect 3.20.0. No later stable Prisma 7 release found. Track an upstream compatible release and test migration+generation. An independently validated override to effect 3.22.1 would require separate approval; none applied. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | Needs owner approval |
| backend / babel-jest / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / babel-plugin-istanbul / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / effect / high | Production<br>@prisma/client@7.10.1 → prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0<br>prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0 | Prisma 7.10.1 pins @prisma/config 7.10.1, which pins effect 3.20.0. No later stable Prisma 7 release found. Track an upstream compatible release and test migration+generation. An independently validated override to effect 3.22.1 would require separate approval; none applied. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | Needs owner approval |
| backend / glob / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | Needs owner approval |
| backend / jest / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-circus / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → jest-circus@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-cli / moderate | Development<br>jest@30.5.2 → jest-cli@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → jest-cli@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → jest-cli@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → jest-cli@30.5.2 → jest-config@30.5.2 → glob@13.0.7<br>jest@30.5.2 → jest-cli@30.5.2 → jest-config@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-config / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → babel-jest@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → jest-config@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-resolve-dependencies / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-resolve-dependencies@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-resolve-dependencies@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-resolve-dependencies@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / jest-runner / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runner@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-runtime / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7<br>jest@30.5.2 → @jest/core@30.5.2 → jest-runtime@30.5.2 → glob@13.0.7 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | Needs owner approval |
| backend / jest-snapshot / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → jest-snapshot@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |
| backend / minimatch / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/reporters@30.5.2 → glob@13.0.7 → minimatch@10.2.6<br>@eslint/js@10.0.1 → eslint@10.15.0 → minimatch@11.0.9<br>@nestjs/cli@12.0.14 → minimatch@11.0.9<br>eslint@10.15.0 → minimatch@11.0.9<br>typescript-eslint@8.73.0 → @typescript-eslint/typescript-estree@8.73.0 → minimatch@11.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Nest CLI 12.0.14 pins minimatch 11.0.9. An upstream CLI update is needed for its low advisory. Matcher 11.0.10 was published 30 November, inside the release-age window. Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) | Needs owner approval |
| backend / prisma / high | Production<br>@prisma/client@7.10.1 → prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0<br>prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0 | Prisma 7.10.1 pins @prisma/config 7.10.1, which pins effect 3.20.0. No later stable Prisma 7 release found. Track an upstream compatible release and test migration+generation. An independently validated override to effect 3.22.1 would require separate approval; none applied. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | Needs owner approval |
| backend / test-exclude / moderate | Development<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → glob@10.5.0 → minimatch@9.0.9<br>jest@30.5.2 → @jest/core@30.5.2 → @jest/transform@30.5.2 → babel-plugin-istanbul@8.0.0 → test-exclude@7.0.2 → minimatch@10.2.6 | Development instrumentation or matching. Remaining parents constrain glob/minimatch below a complete fix; glob 14.0.6 and minimatch 11.0.8 cross the affected older major lines. Review an upstream Jest/coverage release with compatible ranges; test matching and coverage before adoption. Do not downgrade Jest or force a resolution. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Needs owner approval |

## Dependency policy proposal for PR 2.4

Use separate npm ci installs against each reviewed lockfile in CI. Run full and omit-dev audits with a live advisory registry; treat registry errors as an inconclusive check. Propose a failing gate for high/critical production findings with a named, explicitly approved exception and review date for accepted residual risk. Publish tooling advisories separately. Retain exact backend and existing frontend pin conventions. Review weekly and on upstream critical notifications. Product Owner until reassigned names a technical triage owner and approves risk exceptions. No CI or deployment settings were changed here.

## Clean-worktree verification

The baseline is the verified Phase 2B scaffold at 77a45f4. The final run used a new detached checkout of ce708ae and separate installs in both application directories. All HTTP requests targeted loopback. Database checks used a new disposable Compose volume.

| Check | Phase 2B | Phase 2C |
|---|---|---|
| Frontend typecheck | Exit 0 | Exit 0 |
| Frontend lint | 35 errors, 25 warnings | 35 errors, 25 warnings, exit 1 |
| Frontend production build | 14 authored, 17/17 prerendered | 14 authored, 17/17 prerendered, exit 0 |
| Backend typecheck, lint, build | All exit 0, zero lint problems | All exit 0, zero lint problems |
| Unit and end-to-end tests | 17 and 2 passed | 17 and 2 passed |
| Migrations and reference seed | Second run applied no migrations, counts 16 / 2 | Second run applied no migrations, counts 16 / 2 |
| Database outage | Liveness 200, readiness 503 | Liveness 200, readiness 503 |

Each of groups A–D was checked before commit in both app directories. Frontend lint exited 1 with its baseline totals in all four groups. All other typecheck, build, lint and test commands returned 0.

### frontend install and checks


```text
$ npm.cmd ci

added 354 packages, and audited 355 packages in 2m

142 packages are looking for funding
  run `npm fund` for details

1 low severity vulnerability

To address all issues, run:
  npm audit fix

Run `npm audit` for details.
npm warn allow-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn allow-scripts   unrs-resolver@1.12.2 (postinstall: node postinstall.js)
npm warn allow-scripts
npm warn allow-scripts Run `npm approve-scripts --allow-scripts-pending` to review, or `npm approve-scripts <pkg>` to allow.

exit 0
```


```text
$ node node_modules/typescript/bin/tsc --noEmit --incremental false

exit 0
```

<details><summary>Frontend lint output</summary>


```text
$ npm.cmd run lint

> pr-template@0.1.0 lint
> eslint


C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\html-to-jsx.js
  1:12  error  A `require()` style import is forbidden  @typescript-eslint/no-require-imports

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\article\page.tsx
  46:159  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  46:173  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  49:21   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  49:29   error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  49:79   error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities
  49:275  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  63:308  error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\editorial-guidelines\page.tsx
  54:38   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  54:59   error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:118  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:133  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:135  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:151  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:156  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  76:174  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  77:149  error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\featured\page.tsx
    6:37  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
    9:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   28:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  187:82  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`                                                                                                                                                                                                                          react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\how-it-works\page.tsx
   93:83  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`                                                                                                                                                                                                                          react/no-unescaped-entities
  101:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  137:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\page.tsx
   75:37  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
   78:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   97:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  111:7   warning  'recentNewsCards' is assigned a value but never used                                                                                                                                                                                                                                     @typescript-eslint/no-unused-vars
  180:7   warning  'CubeCard' is assigned a value but never used                                                                                                                                                                                                                                            @typescript-eslint/no-unused-vars
  180:37  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
  183:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  194:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  268:40  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
  280:13  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  295:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  346:40  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
  349:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  376:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  473:17  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  490:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  520:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  638:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  669:19  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  917:28  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`                                                                                                                                                                                                                          react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\press-releases\page.tsx
    6:37  error    Unexpected any. Specify a different type                                                                                                                                                                                                                                                 @typescript-eslint/no-explicit-any
    9:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
   28:9   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  187:85  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`                                                                                                                                                                                                                          react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\privacy\page.tsx
  29:41  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:44  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:47  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:51  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:57  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities
  29:60  error  `"` can be escaped with `&quot;`, `&ldquo;`, `&#34;`, `&rdquo;`  react/no-unescaped-entities

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\app\why-us\page.tsx
  18:88  error    `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`                                                                                                                                                                                                                          react/no-unescaped-entities
  57:11  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  80:7   warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\components\Footer.tsx
  12:15  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

C:\Users\Aditya\.codex\worktrees\phase2c-after\The-Press-Release\frontend\src\components\Header.tsx
  15:11  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element
  25:15  error    Do not use an `<a>` element to navigate to `/`. Use `<Link />` from `next/link` instead. See: https://nextjs.org/docs/messages/no-html-link-for-pages                                                                                                                                    @next/next/no-html-link-for-pages

✖ 60 problems (35 errors, 25 warnings)


exit 1
```

</details>


```text
$ npm.cmd run build

> pr-template@0.1.0 build
> next build

▲ Next.js 16.4.5 (Turbopack)
✓ Running next.config.ts took 1552ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.7s
  Running TypeScript ...
  Finished TypeScript in 4.1s ...
  Collecting page data using 11 workers ...
  Generating static pages using 11 workers (0/17) ...
  Generating static pages using 11 workers (4/17)
  Generating static pages using 11 workers (8/17)
  Generating static pages using 11 workers (12/17)
✓ Generating static pages using 11 workers (17/17) in 524ms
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
```

### backend install and checks


```text
$ npm.cmd ci
npm warn deprecated glob@10.5.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me

added 657 packages, and audited 658 packages in 1m

149 packages are looking for funding
  run `npm fund` for details

22 vulnerabilities (1 low, 18 moderate, 3 high)

To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.
npm warn allow-scripts 3 packages have install scripts not yet covered by allowScripts:
npm warn allow-scripts   @parcel/watcher@2.6.0 (install: node scripts/build-from-source.js)
npm warn allow-scripts   @prisma/engines@7.10.1 (postinstall: node scripts/postinstall.js)
npm warn allow-scripts   prisma@7.10.1 (preinstall: node scripts/preinstall-entry.js)
npm warn allow-scripts
npm warn allow-scripts Run `npm approve-scripts --allow-scripts-pending` to review, or `npm approve-scripts <pkg>` to allow.

exit 0
```


```text
$ npm.cmd run typecheck

> press-release-backend@0.1.0 typecheck
> npm run db:generate && tsc --noEmit


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 91ms


exit 0
```


```text
$ npm.cmd run lint

> press-release-backend@0.1.0 lint
> eslint . --max-warnings 0


exit 0
```


```text
$ npm.cmd run build

> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
┌─────────────────────────────────────────────────────────┐
│  Update available 7.10.1 -> 8.0.0-rc.40                 │
│                                                         │
│  This is a major update - please follow the guide at    │
│  https://pris.ly/d/major-version-upgrade                │
│                                                         │

│  Run the following to update                            │
│    npm i --save-dev prisma@latest                       │
✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 39ms

│    npm i @prisma/client@latest                          │
└─────────────────────────────────────────────────────────┘

exit 0
```


```text
$ npm.cmd test

> press-release-backend@0.1.0 pretest
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 43ms


> press-release-backend@0.1.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.spec.cjs

(node:30208) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Snapshots:   0 total
Time:        0.274 s
Ran all test suites.

exit 0
```


```text
$ npm.cmd run test:e2e

> press-release-backend@0.1.0 pretest:e2e
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 86ms


> press-release-backend@0.1.0 test:e2e
> node node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.e2e.cjs

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Snapshots:   0 total
Time:        10.717 s
Ran all test suites.

exit 0
```

### Production frontend HTTP checks

GET requests against the built app. Each row shows status, path and the title parsed from the HTML response. Titles are existing page metadata.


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

### Migrations and seed


```text
Initial public table count: 0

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

> press-release-backend@0.1.0 db:seed
> node dist/seed.js

After seed 1
 regions | industries
---------+------------
      16 |          2
(1 row)


> press-release-backend@0.1.0 db:seed
> node dist/seed.js

After seed 2
 regions | industries
---------+------------
      16 |          2
(1 row)
```

### Live API and CORS


```text
DB up /health HTTP 200 {"status":"ok"} Cache-Control=no-store
DB up /health/ready HTTP 200 {"status":"ok"} Cache-Control=no-store
OPTIONS http://localhost:3000 HTTP 204 Allow-Origin=http://localhost:3000 Allow-Credentials=true
OPTIONS http://denied.invalid HTTP 404 Allow-Origin=(absent) Allow-Credentials=(absent)
 Container tpr_phase2c_final-postgres-1 Stopping
 Container tpr_phase2c_final-postgres-1 Stopped
DB down /health HTTP 200 {"status":"ok"} Cache-Control=no-store
DB down /health/ready HTTP 503 {"status":"degraded"} Cache-Control=no-store
```
