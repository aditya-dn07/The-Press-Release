# PR 2.2a · local verification, 9 December 2026

**STOP.** The transcripts cover the throwaway compatibility experiment and existing scaffold. No application auth implementation or new migration exists on the identity-core branch.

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
