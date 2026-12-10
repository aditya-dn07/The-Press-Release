# Phase 4B carry-over review for 4C

Compared committed trees 9ecf0bf and 6cb23ce. Existing assertions were reviewed against the owner-approved 4B decisions, separately from newly added tests.

| Existing file changed in 4B | Old assertion/behavior | New assertion/behavior | Approved justification |
|---|---|---|---|
| backend/test/release-policy.spec.cjs | Owner/Contributor private draft actions allowed for Pending; Rejected denied; a granted Verified Contributor could submit/resubmit | Private actions allowed for Unverified, Pending and Rejected; Suspended/unknown denied; Contributor submit/resubmit denied even with the historical grant | 4B decisions 1–2: both client roles draft; only Verified Owners submit |
| backend/test/permissions.spec.cjs | clientAllows(Contributor, submit/resubmit, true) returned true | Both return false; unknown/staff/billing/organisation denials retained | 4B decision 1: historical flags do not authorise Contributor submission |
| backend/test/auth.e2e.cjs | Owner's legacy grant made permissions.organisation(..., release.submit) return membership.canSubmit=true | Database flag still stores true, remains Owner-controlled and audited; permission lookup returns 403 | 4B decision 1; invitation, revocation, foreign-tenant and rollback checks retained |
| frontend/test/client.spec.ts | Verified inactive newsroom was activated during the original journey | Adds activation while Pending and asserts public 404, deactivates, then runs the original Verified activation checks | 4A decision 8 and explicit 4B carry-over request: public newsroom needs Verified AND active |
| backend/test/public-fixture.cjs | Disposable connections had no idle error listener; package seed absent | Records the first idle error and PostgreSQL start time, exposes check(), seeds the universal placeholder package; no assertions removed | Explicit 4B carry-over interruption diagnosis and decision 13 |
| frontend/scripts/run-smoke.mjs | Private files shared dense authentication journeys/fixtures | Discovers every test, isolates each private test/project in a fresh fixture, waits for child close, retries=0 | Explicit whole-suite requirement; confirmed /me identity-quota coupling in the first 4B whole run; no limits raised |

New in 4B (no prior assertions): backend/test/fixture-lifecycle.e2e.cjs, release-editor-policy.spec.cjs, release-extra.e2e.cjs, release-migration.e2e.cjs, releases.e2e.cjs; frontend/test/releases.spec.ts. Reader and public assertion files were unchanged.

## Browser scenario coverage

All cases below are in frontend/test/releases.spec.ts and run under both desktop and mobile Playwright projects. No scenario is inferred from a backend-only test.

| Required 4B scenario | Exact Playwright test | Evidence inside the test |
|---|---|---|
| Verified Owner journey, Contributor edit, preview, submit, recall, resubmit, counts | Owner and Contributor draft lifecycle, every step, preview, immutable submission and resubmission | UI registration/verification; domain CLI; second browser context; shared byline edit; locked Submitted UI; recall; fixture-only Changes Requested; second submission and dashboard assertions |
| Contributor controls | Same lifecycle test | Submit/Recall/Delete absent from Contributor editor; Delete absent on status page |
| Pending organisation blocked submit | Autosave outage, preserved local text, stale revision conflict, unsaved warning and pending submit guard | Visible Verified-only explanation and disabled submit |
| Saving/saved/failed and text retention | Same autosave test | Delayed intercepted PATCH 503, Saving and Save failed status, unchanged Story body, retry after removing interception |
| Conflict without overwrite | Same autosave test | Two contexts use one initial revision; stale writer sees Conflict and keeps its summary; API still returns successful writer's summary |
| Unsaved warning | Same autosave test | Unsaved navigation dialog dismissed; editor URL retained |
| Authenticated preview and public draft 404 | Lifecycle and autosave tests | Banner, noindex, no-store, signed-out redirects for all five routes, public slug 404 |
| Preview escaping and same renderer | Preview shares the public renderer, escapes legacy hostile text and private lifecycle stays out of XML | Compares private/public rendered body HTML; fixture injects hostile legacy HTML and checks escaped text/no script; all private states excluded from feeds/sitemap |
| Keyboard stepper | Lifecycle test via step() | Focus button, press Enter, aria-current=step and focused heading on each of seven steps |
| Axe on every route and step, zero hash links, responsive width | Lifecycle test via axe() and create() | List, new, status, preview and every editor step; WCAG 2/2.1 A/AA; no bare hash links or horizontal overflow |

No missing requested 4B scenario was found in this review; the existing journey tests are unchanged in 4C. New 4C checks are separate focused tests. The current complete-run result and PostgreSQL interruption status are recorded in STATUS.md; historical 4B attempts are not presented as this run's evidence.
