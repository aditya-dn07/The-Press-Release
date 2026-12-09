# PR 2.2a · local verification, 9 December 2026

## PR 2.2a fallback verification at `6ab99d8`

The owner selected the thin NestJS implementation after the second Better Auth spike. The results here come from the local run recorded with the implementation. This documentation review checked the committed code and assertions. [Backend verification record](../backend/README.md) · [Database and HTTP tests](../backend/test/auth.e2e.cjs)

### Login audit rollback

The test registered and verified a fresh Reader, then added a disposable PostgreSQL CHECK constraint that rejects `login_success`. The login transaction inserted the session before attempting the audit insert. The controller writes the cookie only after that transaction commits. An independent SQL connection counted records for the same Reader after the HTTP response. [Transaction](../backend/src/auth/identity.service.ts) · [Controller](../backend/src/auth/auth.controller.ts)

| Observed case | Login HTTP | Set-Cookie headers | Persisted sessions | Committed login_success events |
|---|---:|---:|---:|---:|
| Database rejected audit insert | 500 | 0 | 0 | 0 |
| Constraint removed, same credentials retried | 200 | 1 | 1 | 1 |

The control cookie also returned 200 from `GET /me`. Separate tests injected audit failures during registration, reset, password change and logout. PostgreSQL rejected UPDATE, DELETE and TRUNCATE against audit history.

### Other recorded results

| Check | Result at the implementation commit |
|---|---|
| Clean install, typecheck, lint, build | Exit 0 for each. Jest passed 27 unit and 15 end-to-end tests. |
| Verify and reset replay, tested separately | Ten simultaneous POSTs produced one 204 and nine 400 responses per purpose. Each subsequent replay returned 400. Each challenge produced one success audit event and zero cookies. |
| Session lifecycle | Register 202 → verify 204 → login 200 → /me 200 → logout 204 → /me 401. |
| Migrations | Empty database and seeded 2.1 upgrade passed. A repeat deploy applied nothing. The upgrade preserved 16 regions and two placeholder industries. |
| Health | With PostgreSQL up, both probes returned 200. With it down, liveness returned 200 and readiness 503. All used no-store. |
| Backend audit, before and after | Full dependency tree had 1 low, 18 moderate, 3 high and 0 critical. Production dependencies had 3 high and 0 at other severities. These are historical counts from the recorded run. |

## Historical compatibility and scaffold transcripts

The following STOP results belong to the earlier candidate experiments.

## Preconditions

```text
$ git status
On branch phase-2/promotion-pack
nothing to commit, working tree clean
$ git rev-parse --short HEAD
fe84948
$ git rev-parse main
d3b77fb87977dfd245f162a9a7d640f230146956
$ docker info
Server:
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine; check if the path is correct and if the daemon is running: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

Two matching project servers stopped before testing. A detached checkout at f4573ae used backend/ as working directory.

```text
$ node -v
v24.18.0
$ npm.cmd -v
11.16.0
$ npm.cmd ci --no-audit --no-fund
added 657 packages in 25s
$ npm.cmd install --save-exact better-auth@1.7.28 --no-audit --no-fund
added 19 packages in 45s
candidate install exit 0
```

npm reported the existing glob 10.5.0 deprecation and pending allowScripts notices for @parcel/watcher, @prisma/engines and prisma. No policy change. Neither the experiment nor its npm changes were copied back.

## Execution

Each probe ran the built scaffold with a memory identity adapter, official Node handler and temporary Nest controller. MailPort captured callback URLs in process. The Nest guard resolved the session and checked a status switch. The first pass used a non-Secure cookie and the default redirect. The second enabled Secure, removed callbackURL to distinguish verification success from redirects, and used short test-only expiry. A Node client explicitly forwarded session cookies. Test secrets were generated locally; Set-Cookie values were masked before output.

## Blocked verification

**Blocked on PostgreSQL:** migration from empty, upgrade over 2.1, second deploy, adapter CRUD, UTC and uniqueness constraints, persistent token consumption under concurrency, durable audit including UPDATE/DELETE/TRUNCATE refusal, persisted suspension and healthy readiness. The initial e2e call refused the deliberately unavailable database address outside its permitted Compose target. The rerun on the required address is included below.

**Blocked on the gate:** production startup checks, project endpoint schema and enumeration tests, browser-level cookie and CSRF checks, the project log-hygiene test, and the built project API register→verify→login→me→logout→401 exercise. The following are scaffold and spike results only.

<details><summary>node spike.mjs (HTTP)</summary>

```text
Prisma adapter factory function generated region delegate object
health 200
ready DB down 503
anonymous me 401
register 200
unverified login 403
MailPort captured verification true
verification 302
repeat verification 302
verified login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=1800; Domain=localhost; Path=/; HttpOnly; SameSite=Strict
me 200
status denied by Nest stub 401
list sessions 200
list sessions 200
list sessions 429
CORS allowed http://localhost:31337
CORS denied null
foreign Origin sign-out 403
reset request 200
MailPort captured reset true
reset confirm 200
repeat reset confirm 400
old session after reset 401
```

</details>

<details><summary>node spike.mjs (Secure and replay checks)</summary>

```text
Prisma adapter factory function generated region delegate object
health 200
ready DB down 503
anonymous me 401
register 200
unverified login 403
MailPort captured verification true
verification 200
repeat verification 200
session creation audit hook fired
verified login 200
Set-Cookie __Secure-spike.session_token=[MASKED]; Max-Age=1800; Domain=localhost; Path=/; HttpOnly; Secure; SameSite=Strict
me 200
status denied by Nest stub 401
session creation audit hook fired
session count 2
revoke own second session 200
revoked second me 401
list sessions 200
list sessions 429
list sessions 429
CORS allowed http://localhost:31337
CORS denied null
foreign Origin sign-out 403
reset request 200
MailPort captured reset true
reset confirm 200
repeat reset confirm 400
old session after reset 401
expired verification 401
expired reset 400
```

</details>

<details><summary>npm.cmd run typecheck</summary>

```text
> press-release-backend@0.1.0 typecheck
> npm run db:generate && tsc --noEmit


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 97ms
```

</details>

<details><summary>npm.cmd run lint</summary>

```text
> press-release-backend@0.1.0 lint
> eslint . --max-warnings 0
```

</details>

<details><summary>npm.cmd run build</summary>

```text
> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 35ms
```

</details>

<details><summary>npm.cmd test</summary>

```text
> press-release-backend@0.1.0 pretest
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 39ms


> press-release-backend@0.1.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.spec.cjs

(node:26044) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Snapshots:   0 total
Time:        0.167 s, estimated 1 s
Ran all test suites.
```

</details>

<details><summary>npm.cmd run test:e2e</summary>

```text
> press-release-backend@0.1.0 pretest:e2e
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 40ms


> press-release-backend@0.1.0 test:e2e
> node node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.e2e.cjs

FAIL test/foundation.e2e.cjs
  ● migrates an empty disposable database, preserves identities and edits on reseed, and reports ready

    connect ECONNREFUSED 127.0.0.1:55432

Test Suites: 1 failed, 1 total
Tests:       1 failed, 1 passed, 2 total
Snapshots:   0 total
Time:        1.009 s, estimated 2 s
Ran all test suites.
```

</details>

<details><summary>npm.cmd audit --json (baseline)</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@jest/core": {
      "name": "@jest/core",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/reporters",
        "@jest/transform",
        "jest-config",
        "jest-resolve-dependencies",
        "jest-runner",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/core"
      ],
      "fixAvailable": true
    },
    "@jest/expect": {
      "name": "@jest/expect",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [
        "@jest/globals"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/expect"
      ],
      "fixAvailable": true
    },
    "@jest/globals": {
      "name": "@jest/globals",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/globals"
      ],
      "fixAvailable": true
    },
    "@jest/reporters": {
      "name": "@jest/reporters",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "glob"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/reporters"
      ],
      "fixAvailable": true
    },
    "@jest/transform": {
      "name": "@jest/transform",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-plugin-istanbul"
      ],
      "effects": [
        "jest-snapshot"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/transform"
      ],
      "fixAvailable": true
    },
    "@nestjs/cli": {
      "name": "@nestjs/cli",
      "severity": "low",
      "isDirect": true,
      "via": [
        "minimatch"
      ],
      "effects": [],
      "range": ">=12.0.14",
      "nodes": [
        "node_modules/@nestjs/cli"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "babel-jest": {
      "name": "babel-jest",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "babel-plugin-istanbul"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/babel-jest"
      ],
      "fixAvailable": true
    },
    "babel-plugin-istanbul": {
      "name": "babel-plugin-istanbul",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "test-exclude"
      ],
      "effects": [
        "@jest/transform",
        "babel-jest"
      ],
      "range": ">=8.0.0",
      "nodes": [
        "node_modules/babel-plugin-istanbul"
      ],
      "fixAvailable": true
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "glob": {
      "name": "glob",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1250742,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal",
          "url": "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4",
          "severity": "moderate",
          "cwe": [
            "CWE-400"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=9.0.0 <13.0.7"
        },
        {
          "source": 1250818,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern`",
          "url": "https://github.com/advisories/GHSA-qxr8-q827-836c",
          "severity": "moderate",
          "cwe": [
            "CWE-400",
            "CWE-405",
            "CWE-770"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=13.0.5 <=14.0.5"
        },
        {
          "source": 1251594,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces",
          "url": "https://github.com/advisories/GHSA-c6wh-w8c3-cv3g",
          "severity": "moderate",
          "cwe": [
            "CWE-20",
            "CWE-693"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=14.0.5"
        },
        "minimatch"
      ],
      "effects": [
        "@jest/reporters",
        "jest-config",
        "jest-runtime",
        "test-exclude"
      ],
      "range": "<=14.0.5",
      "nodes": [
        "node_modules/glob",
        "node_modules/test-exclude/node_modules/glob"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest": {
      "name": "jest",
      "severity": "moderate",
      "isDirect": true,
      "via": [
        "@jest/core",
        "jest-cli"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-circus": {
      "name": "jest-circus",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-circus"
      ],
      "fixAvailable": true
    },
    "jest-cli": {
      "name": "jest-cli",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/core",
        "jest-config"
      ],
      "effects": [
        "jest"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-cli"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-config": {
      "name": "jest-config",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-jest",
        "glob",
        "jest-circus",
        "jest-runner"
      ],
      "effects": [
        "@jest/core",
        "jest-cli"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-config"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-resolve-dependencies": {
      "name": "jest-resolve-dependencies",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-resolve-dependencies"
      ],
      "fixAvailable": true
    },
    "jest-runner": {
      "name": "jest-runner",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "jest-runtime"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runner"
      ],
      "fixAvailable": true
    },
    "jest-runtime": {
      "name": "jest-runtime",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/globals",
        "@jest/transform",
        "glob",
        "jest-snapshot"
      ],
      "effects": [
        "jest-circus",
        "jest-runner"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runtime"
      ],
      "fixAvailable": true
    },
    "jest-snapshot": {
      "name": "jest-snapshot",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform"
      ],
      "effects": [
        "@jest/expect",
        "jest-resolve-dependencies"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-snapshot"
      ],
      "fixAvailable": true
    },
    "minimatch": {
      "name": "minimatch",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1244623,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch has potential denial of service via globparts amplification",
          "url": "https://github.com/advisories/GHSA-g3hv-75wg-m249",
          "severity": "moderate",
          "cwe": [
            "CWE-405"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=7.0.0 <11.0.1"
        },
        {
          "source": 1251034,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: minimatch.escape() output matches more or less than the literal input",
          "url": "https://github.com/advisories/GHSA-c859-jr93-m5j4",
          "severity": "moderate",
          "cwe": [
            "CWE-116"
          ],
          "cvss": {
            "score": 5.4,
            "vectorString": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:L/A:N"
          },
          "range": ">=7.4.0 <=11.0.7"
        },
        {
          "source": 1251593,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: Proto Key Bypasses Cache-Key Weighting in minimatch's Shared Matcher Cache",
          "url": "https://github.com/advisories/GHSA-3924-r96c-gp9w",
          "severity": "low",
          "cwe": [
            "CWE-1321"
          ],
          "cvss": {
            "score": 3.7,
            "vectorString": "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:N/I:L/A:N"
          },
          "range": ">=11.0.6 <=11.0.9"
        }
      ],
      "effects": [
        "@nestjs/cli",
        "glob",
        "test-exclude"
      ],
      "range": "7.0.0 - 11.0.9",
      "nodes": [
        "node_modules/glob/node_modules/minimatch",
        "node_modules/minimatch",
        "node_modules/test-exclude/node_modules/glob/node_modules/minimatch",
        "node_modules/test-exclude/node_modules/minimatch"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "test-exclude": {
      "name": "test-exclude",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "glob",
        "minimatch"
      ],
      "effects": [
        "babel-plugin-istanbul"
      ],
      "range": ">=7.0.0",
      "nodes": [
        "node_modules/test-exclude"
      ],
      "fixAvailable": true
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 1,
      "moderate": 18,
      "high": 3,
      "critical": 0,
      "total": 22
    },
    "dependencies": {
      "prod": 246,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 688
    }
  }
}
```

</details>

<details><summary>npm.cmd audit --omit=dev --json (baseline)</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 0,
      "moderate": 0,
      "high": 3,
      "critical": 0,
      "total": 3
    },
    "dependencies": {
      "prod": 246,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 688
    }
  }
}
```

</details>

<details><summary>npm.cmd audit --json (candidate)</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@jest/core": {
      "name": "@jest/core",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/reporters",
        "@jest/transform",
        "jest-config",
        "jest-resolve-dependencies",
        "jest-runner",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [
        "jest"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/core"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "@jest/expect": {
      "name": "@jest/expect",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [
        "@jest/globals"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/expect"
      ],
      "fixAvailable": true
    },
    "@jest/globals": {
      "name": "@jest/globals",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/globals"
      ],
      "fixAvailable": true
    },
    "@jest/reporters": {
      "name": "@jest/reporters",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "glob"
      ],
      "effects": [
        "@jest/core"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/reporters"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "@jest/transform": {
      "name": "@jest/transform",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-plugin-istanbul"
      ],
      "effects": [
        "jest-snapshot"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/transform"
      ],
      "fixAvailable": true
    },
    "@nestjs/cli": {
      "name": "@nestjs/cli",
      "severity": "low",
      "isDirect": true,
      "via": [
        "minimatch"
      ],
      "effects": [],
      "range": ">=12.0.14",
      "nodes": [
        "node_modules/@nestjs/cli"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "babel-jest": {
      "name": "babel-jest",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "babel-plugin-istanbul"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/babel-jest"
      ],
      "fixAvailable": true
    },
    "babel-plugin-istanbul": {
      "name": "babel-plugin-istanbul",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "test-exclude"
      ],
      "effects": [
        "@jest/transform",
        "babel-jest"
      ],
      "range": ">=8.0.0",
      "nodes": [
        "node_modules/babel-plugin-istanbul"
      ],
      "fixAvailable": true
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "glob": {
      "name": "glob",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1250742,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal",
          "url": "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4",
          "severity": "moderate",
          "cwe": [
            "CWE-400"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=9.0.0 <13.0.7"
        },
        {
          "source": 1250818,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern`",
          "url": "https://github.com/advisories/GHSA-qxr8-q827-836c",
          "severity": "moderate",
          "cwe": [
            "CWE-400",
            "CWE-405",
            "CWE-770"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=13.0.5 <=14.0.5"
        },
        {
          "source": 1251594,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces",
          "url": "https://github.com/advisories/GHSA-c6wh-w8c3-cv3g",
          "severity": "moderate",
          "cwe": [
            "CWE-20",
            "CWE-693"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=14.0.5"
        },
        "minimatch"
      ],
      "effects": [
        "@jest/reporters",
        "jest-config",
        "jest-runtime",
        "test-exclude"
      ],
      "range": "<=14.0.5",
      "nodes": [
        "node_modules/glob",
        "node_modules/test-exclude/node_modules/glob"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest": {
      "name": "jest",
      "severity": "moderate",
      "isDirect": true,
      "via": [
        "@jest/core",
        "jest-cli"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-circus": {
      "name": "jest-circus",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-circus"
      ],
      "fixAvailable": true
    },
    "jest-cli": {
      "name": "jest-cli",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/core",
        "jest-config"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-cli"
      ],
      "fixAvailable": true
    },
    "jest-config": {
      "name": "jest-config",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-jest",
        "glob",
        "jest-circus",
        "jest-runner"
      ],
      "effects": [
        "jest-cli"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-config"
      ],
      "fixAvailable": true
    },
    "jest-resolve-dependencies": {
      "name": "jest-resolve-dependencies",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-resolve-dependencies"
      ],
      "fixAvailable": true
    },
    "jest-runner": {
      "name": "jest-runner",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "jest-runtime"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runner"
      ],
      "fixAvailable": true
    },
    "jest-runtime": {
      "name": "jest-runtime",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/globals",
        "@jest/transform",
        "glob",
        "jest-snapshot"
      ],
      "effects": [
        "jest-circus",
        "jest-runner"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runtime"
      ],
      "fixAvailable": true
    },
    "jest-snapshot": {
      "name": "jest-snapshot",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform"
      ],
      "effects": [
        "@jest/expect",
        "jest-resolve-dependencies"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-snapshot"
      ],
      "fixAvailable": true
    },
    "minimatch": {
      "name": "minimatch",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1244623,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch has potential denial of service via globparts amplification",
          "url": "https://github.com/advisories/GHSA-g3hv-75wg-m249",
          "severity": "moderate",
          "cwe": [
            "CWE-405"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=7.0.0 <11.0.1"
        },
        {
          "source": 1251034,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: minimatch.escape() output matches more or less than the literal input",
          "url": "https://github.com/advisories/GHSA-c859-jr93-m5j4",
          "severity": "moderate",
          "cwe": [
            "CWE-116"
          ],
          "cvss": {
            "score": 5.4,
            "vectorString": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:L/A:N"
          },
          "range": ">=7.4.0 <=11.0.7"
        },
        {
          "source": 1251593,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: Proto Key Bypasses Cache-Key Weighting in minimatch's Shared Matcher Cache",
          "url": "https://github.com/advisories/GHSA-3924-r96c-gp9w",
          "severity": "low",
          "cwe": [
            "CWE-1321"
          ],
          "cvss": {
            "score": 3.7,
            "vectorString": "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:N/I:L/A:N"
          },
          "range": ">=11.0.6 <=11.0.9"
        }
      ],
      "effects": [
        "@nestjs/cli",
        "glob",
        "test-exclude"
      ],
      "range": "7.0.0 - 11.0.9",
      "nodes": [
        "node_modules/glob/node_modules/minimatch",
        "node_modules/minimatch",
        "node_modules/test-exclude/node_modules/glob/node_modules/minimatch",
        "node_modules/test-exclude/node_modules/minimatch"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "test-exclude": {
      "name": "test-exclude",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "glob",
        "minimatch"
      ],
      "effects": [
        "babel-plugin-istanbul"
      ],
      "range": ">=7.0.0",
      "nodes": [
        "node_modules/test-exclude"
      ],
      "fixAvailable": true
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 1,
      "moderate": 18,
      "high": 3,
      "critical": 0,
      "total": 22
    },
    "dependencies": {
      "prod": 265,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 707
    }
  }
}
```

</details>

<details><summary>npm.cmd audit --omit=dev --json (candidate)</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 0,
      "moderate": 0,
      "high": 3,
      "critical": 0,
      "total": 3
    },
    "dependencies": {
      "prod": 265,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 707
    }
  }
}
```

</details>

## Credential and scope checks

Enumerated repository paths with git ls-files -co --exclude-standard and scanned file contents for private-key headers, common AWS/GitHub/live payment token signatures and long quoted literal assignments to auth/session secrets or passwords. Returned paths only. Arbitrary secrets outside these patterns cannot be ruled out. This repository scan does not replace the blocked capture-and-assert runtime log-hygiene test.

```text
Tracked or non-ignored paths: 161 Matching paths: []
```

The branch retains its original backend manifest and lockfile. No auth code, runtime environment values, temporary harness, test mail or credentials are included.

## Docker startup · PR 2.2a retry

Steps 1–3. Startup from the installed CLI succeeded. The sandbox status command could not write the normal CLI log; verified directly in the host context. No observed user interaction, UAC action, WSL shutdown/update or settings change. Engine left running. Output below is from the local machine.

```text
$ Get-Content AGENTS.md,CLAUDE.md
AGENTS.md directs the agent to read the bundled Next.js guide before coding. CLAUDE.md includes AGENTS.md.
```

```text
$ git status; git rev-parse --short HEAD; git rev-parse main
On branch phase-2/identity-core
nothing to commit, working tree clean
60ae297
d3b77fb87977dfd245f162a9a7d640f230146956
```

```text
$ docker info
Client:
 Version:    29.9.3
 Context:    desktop-linux
 Debug Mode: false
 Plugins:
  agent: Docker AI Agent Runner (Docker Inc.)
    Version:  v1.157.2
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-agent.exe
  ai: Docker AI Agent - Ask Gordon (Docker Inc.)
    Version:  v1.33.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-ai.exe
  buildx: Docker Buildx (Docker Inc.)
    Version:  v0.38.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-buildx.exe
  compose: Docker Compose (Docker Inc.)
    Version:  v5.7.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-compose.exe
  debug: Get a shell into any image or container (Docker Inc.)
    Version:  0.49.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-debug.exe
  desktop: Docker Desktop commands (Docker Inc.)
    Version:  4.100.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-desktop.exe
  dhi: CLI for managing Docker Hardened Images (Docker Inc.)
    Version:  v0.0.12
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-dhi.exe
  extension: Manages Docker extensions (Docker Inc.)
    Version:  v0.2.32
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-extension.exe
  init: Creates Docker-related starter files for your project (Docker Inc.)
    Version:  v1.4.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-init.exe
  mcp: Docker MCP Plugin (Docker Inc.)
    Version:  v0.44.3
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-mcp.exe
  model: Docker Model Runner (Docker Inc.)
    Version:  v1.2.9
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-model.exe
  offload: Docker Offload (Docker Inc.)
    Version:  v0.7.47
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-offload.exe
  pass: Docker Pass Secrets Manager Plugin (beta) (Docker Inc.)
    Version:  v0.3.2
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-pass.exe
  sandbox: "docker sandbox" is deprecated, use Docker Sandboxes instead (Docker Inc.)
    Version:  v0.13.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-sandbox.exe
  scout: Docker Scout (Docker Inc.)
    Version:  v1.28.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-scout.exe

Server:
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine; check if the path is correct and if the daemon is running: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

```text
$ Get-Item -LiteralPath 'C:/Program Files/Docker/Docker/Docker Desktop.exe' | Select-Object -ExpandProperty FullName
Get-Command 'Docker Desktop.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
Get-Item:
Line |
   2 |  Get-Item -LiteralPath 'C:/Program Files/Docker/Docker/Docker Desktop. …
     |  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
     | Cannot find path 'C:/Program Files/Docker/Docker/Docker Desktop.exe' because it does not exist.
```

```text
$ Get-Process | Where-Object ProcessName -Match 'docker' | Select-Object Id,ProcessName,MainWindowTitle
Id ProcessName    MainWindowTitle
   -- -----------    ---------------
24556 docker
21228 docker-desktop
```

```text
$ docker desktop --help
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Usage:  docker desktop COMMAND

The Docker Desktop CLI lets you perform key operations such as starting, stopping,
restarting, and updating Docker Desktop directly from the command line.

Management Commands:
  auth         Manage Docker Desktop authentication
  disable      Disable a feature
  enable       Enable a feature
  engine       Commands to list and switch engine modes (Windows only)
  kubernetes   Manage Kubernetes

Commands:
  diagnose     Diagnose Docker Desktop
  logs         Print log entries
  restart      Restart Docker Desktop
  start        Start Docker Desktop
  status       Show the status of the Docker Desktop engines
  stop         Stop Docker Desktop
  update       Manage Docker Desktop updates
  version      Show the Docker Desktop CLI plugin version information

Run 'docker desktop COMMAND --help' for more information on a command.
```

```text
$ docker desktop status
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Failed to fire hook: opening log file: unable to create a log file for docker-desktop.exe in directory C:\Users\Aditya\AppData\Local\Docker\log\host: Access is denied.
Could not retrieve status. Is Docker Desktop running?
You can start Docker Desktop by running 'docker desktop start'.
```

```text
$ docker desktop status (outside sandbox)
Could not retrieve status. Is Docker Desktop running?
You can start Docker Desktop by running 'docker desktop start'.
```

```text
$ docker desktop start
✓ Starting Docker Desktop
```

```text
$ Get-Process | Where-Object {$_.ProcessName -match 'Docker|^consent$'} | Select-Object Id,ProcessName,Path,MainWindowTitle | Format-List
Get-ChildItem -Path "$env:LOCALAPPDATA/Programs" -Filter 'Docker Desktop.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
Id              : 6468
ProcessName     : com.docker.backend
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\resources\com.docker.backend.exe
MainWindowTitle :

Id              : 19892
ProcessName     : com.docker.backend
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\resources\com.docker.backend.exe
MainWindowTitle :

Id              : 15356
ProcessName     : com.docker.build
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\resources\com.docker.build.exe
MainWindowTitle :

Id              : 20660
ProcessName     : docker
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe
MainWindowTitle :

Id              : 3536
ProcessName     : Docker Desktop
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe
MainWindowTitle :

Id              : 10128
ProcessName     : Docker Desktop
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe
MainWindowTitle :

Id              : 10680
ProcessName     : Docker Desktop
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe
MainWindowTitle :

Id              : 34500
ProcessName     : Docker Desktop
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe
MainWindowTitle :

Id              : 36684
ProcessName     : Docker Desktop
Path            : C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe
MainWindowTitle :

Id              : 26516
ProcessName     : docker-desktop
Path            : C:\Users\Aditya\.docker\cli-plugins\docker-desktop.exe
MainWindowTitle :

C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe
C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe
C:\Users\Aditya\AppData\Local\Programs\DockerDesktop\resources\Docker desktop.exe
```

```text
$ docker info (host verification)
Client:
 Version:    29.9.3
 Context:    desktop-linux
 Debug Mode: false
 Plugins:
  agent: Docker AI Agent Runner (Docker Inc.)
    Version:  v1.157.2
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-agent.exe
  ai: Docker AI Agent - Ask Gordon (Docker Inc.)
    Version:  v1.33.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-ai.exe
  buildx: Docker Buildx (Docker Inc.)
    Version:  v0.38.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-buildx.exe
  compose: Docker Compose (Docker Inc.)
    Version:  v5.7.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-compose.exe
  debug: Get a shell into any image or container (Docker Inc.)
    Version:  0.49.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-debug.exe
  desktop: Docker Desktop commands (Docker Inc.)
    Version:  4.100.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-desktop.exe
  dhi: CLI for managing Docker Hardened Images (Docker Inc.)
    Version:  v0.0.12
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-dhi.exe
  extension: Manages Docker extensions (Docker Inc.)
    Version:  v0.2.32
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-extension.exe
  init: Creates Docker-related starter files for your project (Docker Inc.)
    Version:  v1.4.1
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-init.exe
  mcp: Docker MCP Plugin (Docker Inc.)
    Version:  v0.44.3
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-mcp.exe
  model: Docker Model Runner (Docker Inc.)
    Version:  v1.2.9
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-model.exe
  offload: Docker Offload (Docker Inc.)
    Version:  v0.7.47
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-offload.exe
  pass: Docker Pass Secrets Manager Plugin (beta) (Docker Inc.)
    Version:  v0.3.2
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-pass.exe
  sandbox: "docker sandbox" is deprecated, use Docker Sandboxes instead (Docker Inc.)
    Version:  v0.13.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-sandbox.exe
  scout: Docker Scout (Docker Inc.)
    Version:  v1.28.0
    Path:     C:\Users\Aditya\.docker\cli-plugins\docker-scout.exe

Server:
 Containers: 3
  Running: 0
  Paused: 0
  Stopped: 3
 Images: 8
 Server Version: 29.9.3
 Storage Driver: overlayfs
  driver-type: io.containerd.snapshotter.v1
 Logging Driver: local
 Cgroup Driver: cgroupfs
 Cgroup Version: 2
 Plugins:
  Volume: local
  Network: bridge host ipvlan macvlan null overlay
  Log: awslogs fluentd gcplogs gelf journald json-file local splunk syslog
 CDI spec directories:
  /etc/cdi
  /var/run/cdi
 Discovered Devices:
  cdi: docker.com/gpu=webgpu
 Swarm: inactive
 Runtimes: io.containerd.runc.v2 nvidia runc
 Default Runtime: runc
 Init Binary: docker-init
 containerd version: b7a25261e029d68978bbf290df0a62fc819b3c51
 runc version: v1.5.3-0-g46365c62
 init version: de40ad0
 Security Options:
  seccomp
   Profile: builtin
  cgroupns
 Kernel Version: 6.18.58.1-microsoft-standard-WSL2
 Operating System: Docker Desktop
 OSType: linux
 Architecture: x86_64
 CPUs: 12
 Total Memory: 7.378GiB
 Name: docker-desktop
 ID: aececc0e-ad36-4603-9b19-a7569443b5ac
 Docker Root Dir: /var/lib/docker
 Debug Mode: false
 HTTP Proxy: http.docker.internal:3128
 HTTPS Proxy: http.docker.internal:3128
 No Proxy: hubproxy.docker.internal
 Labels:
  com.docker.desktop.address=npipe://\\.\pipe\docker_cli
 Experimental: false
 Insecure Registries:
  hubproxy.docker.internal:5555
  127.0.0.0/8
  ::1/128
 Live Restore Enabled: false
 Firewall Backend: iptables
```

```text
$ docker run --rm hello-world
Unable to find image 'hello-world:latest' locally
latest: Pulling from library/hello-world
4f55086f7dd0: Pulling fs layer
4f55086f7dd0: Download complete
4f55086f7dd0: Pull complete
d5e71e642bf5: Download complete
Digest: sha256:d773b3043ff195081ca084bcc8fa6864d64eb87ae53025ef26286eb397ef89f9
Status: Downloaded newer image for hello-world:latest

Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/
```

```text
$ docker ps
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
```

```text
$ docker context ls
NAME              DESCRIPTION                               DOCKER ENDPOINT                             ERROR
default           Current DOCKER_HOST based configuration   npipe:////./pipe/docker_engine
desktop-linux *   Docker Desktop                            npipe:////./pipe/dockerDesktopLinuxEngine
```

## Spike v2 · PostgreSQL verification and exit checks

Only a detached worktree was used for the candidate. Based on backend/compose.yaml, project tpr2er_60ae297 used a temporary filesystem mount, generated password, database spike_v2 and loopback bind. Windows rejected the first port (56387, bind access forbidden). Recreated only this project's container on OS-assigned port 61900. A separate upgrade_probe database on this same container was used for the upgrade check.

```text
3febd3cdafe7   postgres:17-alpine   "docker-entrypoint.s…"   3 seconds ago   Up 3 seconds (healthy)   127.0.0.1:61900->5432/tcp   tpr2er_60ae297-postgres-1
```

The startup polling loop was stopped when the independent host-side docker info succeeded. Individual transient poll outputs were not retained. No owner dialog was observed. Starter CLI/plugin output and the successful host Server section are above.

**Method.** Ran npm.cmd ci, then exact installs of better-auth@1.7.28 and argon2@0.45.2; no audit fix or dependency overrides. Used generated Prisma client plus a hand-reviewed SQL migration with explicit CHECKs, the folded email index and append-only triggers. Applied both migrations on the empty database. For the separate upgrade rehearsal:

```text
Loaded Prisma config from baseline.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "upgrade_probe", schema "public" at "127.0.0.1:61900"

1 migration found in prisma/migrations

Applying migration `202612070001_reference_data`

The following migration(s) have been applied:

migrations/
  └─ 202612070001_reference_data/
    └─ migration.sql

All migrations have been successfully applied.

> press-release-backend@0.1.0 db:seed
> node dist/seed.js


> press-release-backend@0.1.0 db:migrate:deploy
> prisma migrate deploy

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "upgrade_probe", schema "public" at "127.0.0.1:61900"

2 migrations found in prisma/migrations

Applying migration `202612090001_spike_auth`

The following migration(s) have been applied:

migrations/
  └─ 202612090001_spike_auth/
    └─ migration.sql

All migrations have been successfully applied.

> press-release-backend@0.1.0 db:migrate:deploy
> prisma migrate deploy

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "upgrade_probe", schema "public" at "127.0.0.1:61900"

2 migrations found in prisma/migrations


No pending migrations to apply.
```

The first synthetic fixture reached Better Auth's login throttle before all observations completed. The completed fixture used a separate generated identity and a login quota sufficient for multiple independent session checks; the list-sessions quota remained active. Both executions belong to the same v2 design. The after-hook fault was injected with a temporary constraint rejecting login events, followed by a persisted session-count query. No returned cookie alone cannot prove rollback. Native error stack output is diagnostic only; a real implementation must map safe errors and prove log hygiene.

**Exit status.** Uncommitted experiment: typecheck 0, lint 0, build 0, scaffold unit 17/17, scaffold e2e 2/2. The e2e guard in the throwaway test was adjusted to point to the non-default port and disposable database instead of the normal development target. No baseline test was edited in the retained tree. These results are not acceptance of a complete auth core. The production-config, auth log-hygiene, enumeration and shipped register→verify→login→me→logout suite is gated out. No third spike.

**Built scaffold outage check and cleanup**

```text
DB up /health 200 {"status":"ok"} Cache-Control=no-store
DB up /health/ready 200 {"status":"ok"} Cache-Control=no-store
tpr2er_60ae297-postgres-1
DB down /health 200 {"status":"ok"} Cache-Control=no-store
DB down /health/ready 503 {"status":"degraded"} Cache-Control=no-store
tpr2er_60ae297-postgres-1
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
```

**Secret scan**

```text
Disposable password hits: 0
Tracked or non-ignored paths: 162 Matching paths: []
```

Scanned for the exact generated DB password plus the previously documented credential signatures. These checks cannot establish the absence of all conceivable secrets. Synthetic credentials and raw challenges are excluded from retained evidence.

<details><summary>run.log</summary>

```text
up /health 200
up /health/ready 200
register 200
unverified login 403
anonymous /me 401
old GET path 404
GET left token unconsumed true
verify_email sequential [200] replay 400 audit 1 cookies 0 replayStable true
verify_email concurrent [400,200,400,400,400,400,400,400,400,400] replay 400 audit 1 cookies 0 replayStable true
verify_email expired [400] replay 400 audit 0 cookies 0 replayStable true
verify_email suspended [400] replay 400 audit 0 cookies 0 replayStable true
reset_password sequential [200] replay 400 audit 1 cookies 0 replayStable true
reset_password concurrent [200,400,400,400,400,400,400,400,400,400] replay 400 audit 1 cookies 0 replayStable true
reset_password expired [400] replay 400 audit 0 cookies 0 replayStable true
reset_password suspended [400] replay 400 audit 0 cookies 0 replayStable true
login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax
login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax
verified /me 200
session list 2
own revoke 200
revoked /me 401
suspended login 429
suspended /me 401
CORS http://localhost:31337 null
bad Origin 403
rate 200
rate 200
rate 429
rate 429
login 429
node:internal/modules/run_main:107
    triggerUncaughtException(
    ^

AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

429 !== 200

    at login (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/spike.mjs:104:103)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/spike.mjs:112:2 {
  generatedMessage: true,
  code: 'ERR_ASSERTION',
  actual: 429,
  expected: 200,
  operator: 'strictEqual',
  diff: 'simple'
}

Node.js v24.18.0
```

</details>

<details><summary>complete.log</summary>

```text
up /health 200
up /health/ready 200
register 200
unverified login 403
anonymous /me 401
old GET path 404
GET left token unconsumed true
verify_email sequential [200] replay 400 audit 1 cookies 0 replayStable true
verify_email concurrent [200,400,400,400,400,400,400,400,400,400] replay 400 audit 1 cookies 0 replayStable true
verify_email expired [400] replay 400 audit 0 cookies 0 replayStable true
verify_email suspended [400] replay 400 audit 0 cookies 0 replayStable true
reset_password sequential [200] replay 400 audit 1 cookies 0 replayStable true
reset_password concurrent [200,400,400,400,400,400,400,400,400,400] replay 400 audit 1 cookies 0 replayStable true
reset_password expired [400] replay 400 audit 0 cookies 0 replayStable true
reset_password suspended [400] replay 400 audit 0 cookies 0 replayStable true
login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax
login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax
verified /me 200
session list 2
own revoke 200
revoked /me 401
# SERVER_ERROR:  ForbiddenException: Forbidden
    at before (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/spike.mjs:74:225)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async createWithHooks (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/db/with-hooks.mjs:13:20)
    at async Object.createSession (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/db/internal-adapter.mjs:379:11)
    at async file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/api/routes/sign-in.mjs:355:18
    at async file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/@better-auth/core/dist/api/index.mjs:57:11
    at async internalHandler (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-call/dist/endpoint.mjs:29:20)
    at async file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/api/dispatch.mjs:252:18
    at async processRequest (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-call/dist/router.mjs:83:11)
    at async handler (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-call/dist/router.mjs:106:16) {
  response: { message: 'Forbidden', statusCode: 403 },
  status: 403,
  options: {},
  cause: undefined,
  errorCode: undefined
}
suspended login 500
suspended /me 401
CORS http://localhost:31337 null
bad Origin 403
rate 200
rate 200
rate 429
rate 429
login 200
Set-Cookie spike.session_token=[MASKED]; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax
request reset 202
reset 200
remaining sessions after reset 0
reset-invalidated /me 401
audit hook login count 3
UPDATE rejected
DELETE rejected
TRUNCATE rejected
# SERVER_ERROR:  PrismaClientKnownRequestError:
Invalid `prisma.auditEvent.create()` invocation:


Database error. Code: `23514`. Message: `new row for relation "audit_event" violates check constraint "simulate_unavailable_audit"`
    at vn.handleRequestError (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:65:8640)
    at vn.handleAndLogRequestError (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:65:7929)
    at vn.request (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:65:7636)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async a (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:99:6921)
    at async after (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/spike.mjs:74:267)
    at async file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/db/with-hooks.mjs:35:5
    at async executeHook (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/@better-auth/core/dist/context/transaction.mjs:142:4)
    at async createWithHooks (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/db/with-hooks.mjs:34:15)
    at async Object.createSession (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/better-auth/dist/db/internal-adapter.mjs:379:11) {
  code: 'P2039',
  meta: {
    modelName: 'AuditEvent',
    driverAdapterError: DriverAdapterError: new row for relation "audit_event" violates check constraint "simulate_unavailable_audit"
        at PrismaPgAdapter.onError (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/@prisma/adapter-pg/dist/index.mjs:666:11)
        at PrismaPgAdapter.performIO (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/@prisma/adapter-pg/dist/index.mjs:661:12)
        at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
        at async PrismaPgAdapter.queryRaw (file:///C:/Users/Aditya/.codex/worktrees/phase2er-spike/The-Press-Release/backend/node_modules/@prisma/adapter-pg/dist/index.mjs:595:30)
        at async C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:11:70479
        at async e.interpretNode (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:11:70920)
        at async e.interpretNode (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:11:71857)
        at async e.run (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:11:69273)
        at async e.execute (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:57:815)
        at async yr.request (C:\Users\Aditya\.codex\worktrees\phase2er-spike\The-Press-Release\backend\node_modules\@prisma\client\runtime\client.js:58:2425) {
      cause: [Object]
    }
  },
  clientVersion: '7.10.1'
}
audit fault login 500
audit fault session delta 1 cookies 0
stored algorithm and parameters argon2id v=19 m=19456,t=2,p=1
argon hash/verify ms 19 19
argon hash/verify ms 17 17
argon hash/verify ms 18 17
```

</details>

<details><summary>db-migrate-deploy.log</summary>

```text
> press-release-backend@0.1.0 db:migrate:deploy
> prisma migrate deploy

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "spike_v2", schema "public" at "127.0.0.1:61900"

2 migrations found in prisma/migrations


No pending migrations to apply.
```

</details>

<details><summary>typecheck.log</summary>

```text
> press-release-backend@0.1.0 typecheck
> npm run db:generate && tsc --noEmit


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 70ms
```

</details>

<details><summary>lint.log</summary>

```text
> press-release-backend@0.1.0 lint
> eslint . --max-warnings 0
```

</details>

<details><summary>build.log</summary>

```text
> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 59ms
```

</details>

<details><summary>test.log</summary>

```text
> press-release-backend@0.1.0 pretest
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 65ms


> press-release-backend@0.1.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.spec.cjs

(node:25780) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Snapshots:   0 total
Time:        0.181 s
Ran all test suites.
```

</details>

<details><summary>test-e2e.log</summary>

```text
> press-release-backend@0.1.0 pretest:e2e
> npm run build


> press-release-backend@0.1.0 build
> npm run db:generate && nest build


> press-release-backend@0.1.0 db:generate
> prisma generate

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 82ms


> press-release-backend@0.1.0 test:e2e
> node node_modules/jest/bin/jest.js --runInBand --testMatch **/test/*.e2e.cjs

Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Snapshots:   0 total
Time:        4.573 s
Ran all test suites.
```

</details>

<details><summary>base.json</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@jest/core": {
      "name": "@jest/core",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/reporters",
        "@jest/transform",
        "jest-config",
        "jest-resolve-dependencies",
        "jest-runner",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [
        "jest"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/core"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "@jest/expect": {
      "name": "@jest/expect",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [
        "@jest/globals"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/expect"
      ],
      "fixAvailable": true
    },
    "@jest/globals": {
      "name": "@jest/globals",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/globals"
      ],
      "fixAvailable": true
    },
    "@jest/reporters": {
      "name": "@jest/reporters",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "glob"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/reporters"
      ],
      "fixAvailable": true
    },
    "@jest/transform": {
      "name": "@jest/transform",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-plugin-istanbul"
      ],
      "effects": [
        "jest-snapshot"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/transform"
      ],
      "fixAvailable": true
    },
    "@nestjs/cli": {
      "name": "@nestjs/cli",
      "severity": "low",
      "isDirect": true,
      "via": [
        "minimatch"
      ],
      "effects": [],
      "range": ">=12.0.14",
      "nodes": [
        "node_modules/@nestjs/cli"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "babel-jest": {
      "name": "babel-jest",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "babel-plugin-istanbul"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/babel-jest"
      ],
      "fixAvailable": true
    },
    "babel-plugin-istanbul": {
      "name": "babel-plugin-istanbul",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "test-exclude"
      ],
      "effects": [
        "@jest/transform",
        "babel-jest"
      ],
      "range": ">=8.0.0",
      "nodes": [
        "node_modules/babel-plugin-istanbul"
      ],
      "fixAvailable": true
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "glob": {
      "name": "glob",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1250742,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal",
          "url": "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4",
          "severity": "moderate",
          "cwe": [
            "CWE-400"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=9.0.0 <13.0.7"
        },
        {
          "source": 1250818,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern`",
          "url": "https://github.com/advisories/GHSA-qxr8-q827-836c",
          "severity": "moderate",
          "cwe": [
            "CWE-400",
            "CWE-405",
            "CWE-770"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=13.0.5 <=14.0.5"
        },
        {
          "source": 1251594,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces",
          "url": "https://github.com/advisories/GHSA-c6wh-w8c3-cv3g",
          "severity": "moderate",
          "cwe": [
            "CWE-20",
            "CWE-693"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=14.0.5"
        },
        "minimatch"
      ],
      "effects": [
        "@jest/reporters",
        "jest-config",
        "jest-runtime",
        "test-exclude"
      ],
      "range": "<=14.0.5",
      "nodes": [
        "node_modules/glob",
        "node_modules/test-exclude/node_modules/glob"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest": {
      "name": "jest",
      "severity": "moderate",
      "isDirect": true,
      "via": [
        "@jest/core",
        "jest-cli"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-circus": {
      "name": "jest-circus",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-circus"
      ],
      "fixAvailable": true
    },
    "jest-cli": {
      "name": "jest-cli",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/core",
        "jest-config"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-cli"
      ],
      "fixAvailable": true
    },
    "jest-config": {
      "name": "jest-config",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-jest",
        "glob",
        "jest-circus",
        "jest-runner"
      ],
      "effects": [
        "jest-cli"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-config"
      ],
      "fixAvailable": true
    },
    "jest-resolve-dependencies": {
      "name": "jest-resolve-dependencies",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-resolve-dependencies"
      ],
      "fixAvailable": true
    },
    "jest-runner": {
      "name": "jest-runner",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "jest-runtime"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runner"
      ],
      "fixAvailable": true
    },
    "jest-runtime": {
      "name": "jest-runtime",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/globals",
        "@jest/transform",
        "glob",
        "jest-snapshot"
      ],
      "effects": [
        "@jest/core",
        "jest-circus",
        "jest-runner"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runtime"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-snapshot": {
      "name": "jest-snapshot",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform"
      ],
      "effects": [
        "@jest/expect",
        "jest-resolve-dependencies"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-snapshot"
      ],
      "fixAvailable": true
    },
    "minimatch": {
      "name": "minimatch",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1244623,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch has potential denial of service via globparts amplification",
          "url": "https://github.com/advisories/GHSA-g3hv-75wg-m249",
          "severity": "moderate",
          "cwe": [
            "CWE-405"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=7.0.0 <11.0.1"
        },
        {
          "source": 1251034,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: minimatch.escape() output matches more or less than the literal input",
          "url": "https://github.com/advisories/GHSA-c859-jr93-m5j4",
          "severity": "moderate",
          "cwe": [
            "CWE-116"
          ],
          "cvss": {
            "score": 5.4,
            "vectorString": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:L/A:N"
          },
          "range": ">=7.4.0 <=11.0.7"
        },
        {
          "source": 1251593,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: Proto Key Bypasses Cache-Key Weighting in minimatch's Shared Matcher Cache",
          "url": "https://github.com/advisories/GHSA-3924-r96c-gp9w",
          "severity": "low",
          "cwe": [
            "CWE-1321"
          ],
          "cvss": {
            "score": 3.7,
            "vectorString": "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:N/I:L/A:N"
          },
          "range": ">=11.0.6 <=11.0.9"
        }
      ],
      "effects": [
        "@nestjs/cli",
        "glob",
        "test-exclude"
      ],
      "range": "7.0.0 - 11.0.9",
      "nodes": [
        "node_modules/glob/node_modules/minimatch",
        "node_modules/minimatch",
        "node_modules/test-exclude/node_modules/glob/node_modules/minimatch",
        "node_modules/test-exclude/node_modules/minimatch"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "test-exclude": {
      "name": "test-exclude",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "glob",
        "minimatch"
      ],
      "effects": [
        "babel-plugin-istanbul"
      ],
      "range": ">=7.0.0",
      "nodes": [
        "node_modules/test-exclude"
      ],
      "fixAvailable": true
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 1,
      "moderate": 18,
      "high": 3,
      "critical": 0,
      "total": 22
    },
    "dependencies": {
      "prod": 246,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 688
    }
  }
}
```

</details>

<details><summary>candidate.json</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@jest/core": {
      "name": "@jest/core",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/reporters",
        "@jest/transform",
        "jest-config",
        "jest-resolve-dependencies",
        "jest-runner",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [
        "jest"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/core"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "@jest/expect": {
      "name": "@jest/expect",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [
        "@jest/globals"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/expect"
      ],
      "fixAvailable": true
    },
    "@jest/globals": {
      "name": "@jest/globals",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/globals"
      ],
      "fixAvailable": true
    },
    "@jest/reporters": {
      "name": "@jest/reporters",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "glob"
      ],
      "effects": [
        "@jest/core"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/reporters"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "@jest/transform": {
      "name": "@jest/transform",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-plugin-istanbul"
      ],
      "effects": [
        "jest-snapshot"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/@jest/transform"
      ],
      "fixAvailable": true
    },
    "@nestjs/cli": {
      "name": "@nestjs/cli",
      "severity": "low",
      "isDirect": true,
      "via": [
        "minimatch"
      ],
      "effects": [],
      "range": ">=12.0.14",
      "nodes": [
        "node_modules/@nestjs/cli"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "babel-jest": {
      "name": "babel-jest",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "babel-plugin-istanbul"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/babel-jest"
      ],
      "fixAvailable": true
    },
    "babel-plugin-istanbul": {
      "name": "babel-plugin-istanbul",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "test-exclude"
      ],
      "effects": [
        "@jest/transform",
        "babel-jest"
      ],
      "range": ">=8.0.0",
      "nodes": [
        "node_modules/babel-plugin-istanbul"
      ],
      "fixAvailable": true
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "glob": {
      "name": "glob",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1250742,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal",
          "url": "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4",
          "severity": "moderate",
          "cwe": [
            "CWE-400"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=9.0.0 <13.0.7"
        },
        {
          "source": 1250818,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern`",
          "url": "https://github.com/advisories/GHSA-qxr8-q827-836c",
          "severity": "moderate",
          "cwe": [
            "CWE-400",
            "CWE-405",
            "CWE-770"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=13.0.5 <=14.0.5"
        },
        {
          "source": 1251594,
          "name": "glob",
          "dependency": "glob",
          "title": "Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces",
          "url": "https://github.com/advisories/GHSA-c6wh-w8c3-cv3g",
          "severity": "moderate",
          "cwe": [
            "CWE-20",
            "CWE-693"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=14.0.5"
        },
        "minimatch"
      ],
      "effects": [
        "@jest/reporters",
        "jest-config",
        "jest-runtime",
        "test-exclude"
      ],
      "range": "<=14.0.5",
      "nodes": [
        "node_modules/glob",
        "node_modules/test-exclude/node_modules/glob"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest": {
      "name": "jest",
      "severity": "moderate",
      "isDirect": true,
      "via": [
        "@jest/core",
        "jest-cli"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest"
      ],
      "fixAvailable": {
        "name": "jest",
        "version": "30.4.2",
        "isSemVerMajor": true
      }
    },
    "jest-circus": {
      "name": "jest-circus",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/expect",
        "jest-runtime",
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-circus"
      ],
      "fixAvailable": true
    },
    "jest-cli": {
      "name": "jest-cli",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/core",
        "jest-config"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-cli"
      ],
      "fixAvailable": true
    },
    "jest-config": {
      "name": "jest-config",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "babel-jest",
        "glob",
        "jest-circus",
        "jest-runner"
      ],
      "effects": [
        "jest-cli"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-config"
      ],
      "fixAvailable": true
    },
    "jest-resolve-dependencies": {
      "name": "jest-resolve-dependencies",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "jest-snapshot"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-resolve-dependencies"
      ],
      "fixAvailable": true
    },
    "jest-runner": {
      "name": "jest-runner",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform",
        "jest-runtime"
      ],
      "effects": [],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runner"
      ],
      "fixAvailable": true
    },
    "jest-runtime": {
      "name": "jest-runtime",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/globals",
        "@jest/transform",
        "glob",
        "jest-snapshot"
      ],
      "effects": [
        "jest-circus",
        "jest-runner"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-runtime"
      ],
      "fixAvailable": true
    },
    "jest-snapshot": {
      "name": "jest-snapshot",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "@jest/transform"
      ],
      "effects": [
        "@jest/expect",
        "jest-resolve-dependencies"
      ],
      "range": ">=30.5.0",
      "nodes": [
        "node_modules/jest-snapshot"
      ],
      "fixAvailable": true
    },
    "minimatch": {
      "name": "minimatch",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        {
          "source": 1244623,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch has potential denial of service via globparts amplification",
          "url": "https://github.com/advisories/GHSA-g3hv-75wg-m249",
          "severity": "moderate",
          "cwe": [
            "CWE-405"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": ">=7.0.0 <11.0.1"
        },
        {
          "source": 1251034,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: minimatch.escape() output matches more or less than the literal input",
          "url": "https://github.com/advisories/GHSA-c859-jr93-m5j4",
          "severity": "moderate",
          "cwe": [
            "CWE-116"
          ],
          "cvss": {
            "score": 5.4,
            "vectorString": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:L/A:N"
          },
          "range": ">=7.4.0 <=11.0.7"
        },
        {
          "source": 1251593,
          "name": "minimatch",
          "dependency": "minimatch",
          "title": "minimatch: Proto Key Bypasses Cache-Key Weighting in minimatch's Shared Matcher Cache",
          "url": "https://github.com/advisories/GHSA-3924-r96c-gp9w",
          "severity": "low",
          "cwe": [
            "CWE-1321"
          ],
          "cvss": {
            "score": 3.7,
            "vectorString": "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:N/I:L/A:N"
          },
          "range": ">=11.0.6 <=11.0.9"
        }
      ],
      "effects": [
        "@nestjs/cli",
        "glob",
        "test-exclude"
      ],
      "range": "7.0.0 - 11.0.9",
      "nodes": [
        "node_modules/glob/node_modules/minimatch",
        "node_modules/minimatch",
        "node_modules/test-exclude/node_modules/glob/node_modules/minimatch",
        "node_modules/test-exclude/node_modules/minimatch"
      ],
      "fixAvailable": {
        "name": "@nestjs/cli",
        "version": "12.0.13",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "test-exclude": {
      "name": "test-exclude",
      "severity": "moderate",
      "isDirect": false,
      "via": [
        "glob",
        "minimatch"
      ],
      "effects": [
        "babel-plugin-istanbul"
      ],
      "range": ">=7.0.0",
      "nodes": [
        "node_modules/test-exclude"
      ],
      "fixAvailable": true
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 1,
      "moderate": 18,
      "high": 3,
      "critical": 0,
      "total": 22
    },
    "dependencies": {
      "prod": 271,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 713
    }
  }
}
```

</details>

<details><summary>baseprod.json</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 0,
      "moderate": 0,
      "high": 3,
      "critical": 0,
      "total": 3
    },
    "dependencies": {
      "prod": 246,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 688
    }
  }
}
```

</details>

<details><summary>candidateprod.json</summary>

```text
{
  "auditReportVersion": 2,
  "vulnerabilities": {
    "@prisma/config": {
      "name": "@prisma/config",
      "severity": "high",
      "isDirect": false,
      "via": [
        "effect"
      ],
      "effects": [
        "prisma"
      ],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/@prisma/config"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "effect": {
      "name": "effect",
      "severity": "high",
      "isDirect": false,
      "via": [
        {
          "source": 1248071,
          "name": "effect",
          "dependency": "effect",
          "title": "Effect: ReDoS in Schema.TemplateLiteral compiled regex",
          "url": "https://github.com/advisories/GHSA-7589-6fvf-x4pw",
          "severity": "high",
          "cwe": [
            "CWE-1333"
          ],
          "cvss": {
            "score": 0,
            "vectorString": null
          },
          "range": "<=3.22.0"
        }
      ],
      "effects": [
        "@prisma/config"
      ],
      "range": "<=3.22.0",
      "nodes": [
        "node_modules/effect"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    },
    "prisma": {
      "name": "prisma",
      "severity": "high",
      "isDirect": true,
      "via": [
        "@prisma/config"
      ],
      "effects": [],
      "range": ">=6.13.0-dev.1",
      "nodes": [
        "node_modules/prisma"
      ],
      "fixAvailable": {
        "name": "prisma",
        "version": "6.12.0",
        "isSemVerMajor": true
      }
    }
  },
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 0,
      "moderate": 0,
      "high": 3,
      "critical": 0,
      "total": 3
    },
    "dependencies": {
      "prod": 271,
      "dev": 439,
      "optional": 36,
      "peer": 3,
      "peerOptional": 0,
      "total": 713
    }
  }
}
```

</details>
