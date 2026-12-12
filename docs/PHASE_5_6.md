# Editorial, publication and page UI work

12 December 2026. The owner explicitly authorised Phases 5 and 6 and fixes across every page in this chat. This supersedes the earlier stop-before-Phase-5 boundary. It authorises local implementation and verification. Hosting, live providers, commercial terms and legal/retention decisions remain in LAUNCH_GATES.md.

## Delivered workflow

`/admin` is the named staff workspace. Verified staff enrol and verify MFA at `/staff/mfa`; login redirects restricted staff there. `/staff-invite` accepts existing email-bound invitations. The first Administrator still uses the existing bootstrap CLI. The server reloads permissions and sessions for every action. Finance/Support gain no editorial permissions. Administrators publish; Editors review their assignments and may claim unassigned submissions. Client membership/creation prevents self-review.

The queue filters status and searches release/company/client names or email, within the actor's scope. Assignment, checklist, comments, escalation, change requests, rejection and approval are persisted against an immutable submitted version. Escalation returns the work to the Administrator queue. Change/rejection reasons and client responses are readable by the organisation; internal notes and assignment details stay with staff. Client versions have their own private read-only route. Viewing a historical version in staff review hides all decision controls.

Approval records the exact version and revision. Scheduling, rescheduling and cancellation preserve that approval only for the same content. Administrative reopening cancels pending work and revokes approval. The worker checks organisation eligibility, current status, active job, due instant, latest version and approval/revision under the same organisation lock used by client writes. A mismatch invalidates the job and returns a scheduled release to review. There is no client publication endpoint.

The separate BullMQ worker reconciles PostgreSQL pending jobs into a database-specific Redis queue. A process restart or a lost enqueue cannot lose a committed schedule. Redis jobs contain only a database job ID. Publication, owned receipt, audit, notification intent and job completion commit in one database transaction. Concurrent or retried execution cannot create a second publication. Publish-now uses the same operation as the worker. Pending failures retry; staff can inspect job state and use Publish now to retry a still-approved schedule.

Schedules store the UTC instant and IANA zone. Input requires an explicit offset that round-trips to the selected zone. Both Auckland autumn occurrences can be selected; spring gaps, mismatched offsets, invalid dates/zones and past times are rejected. Operational displays identify Pacific/Auckland explicitly; the original client date component continues to use the browser's zone.

Withdrawal requires a reason and updates the release, receipt, audit and notification intent together. Lists, detail, related content, newsroom, feeds, sitemap and public media use the existing visibility relation. Public image responses now require revalidation (`public, max-age=0, must-revalidate`), replacing the former five-minute local cache window. Conditional reads still recheck eligibility before returning 304. External CDN/proxy purge remains unverified.

The client publication report records the permalink, UTC publication time, status, categories and newsroom at publication. It shows actual local notification states, offers CSV and print/save-as-PDF, and claims no external placement or readership. Notification intents have release IDs; publication/withdrawal intents are unique per release/recipient/event. Delivery leases and bounded retries recover pending, failed and abandoned sends. Email delivery is at least once: a crash after sending but before recording success can repeat an email. It cannot duplicate the business publication or its notification intent.

## Administrative controls

Organisations, taxonomy, versioned public guidelines, newsroom moderation/corrections, staff accounts, aggregate Reader management and a safe audit viewer have dedicated screens. Verification reuses the existing fresh-MFA decision service. Existing taxonomy slugs stay fixed. Guideline revisions and review records are immutable; decisions retain the guideline revision used. Staff newsroom suspension is separate from Owner activation, so an Owner cannot undo moderation.

Reader totals contain no individual reading choices. Exact-email account lookup/export requires a recorded operational reason and returns account identity/status/membership roles only. Suspension revokes sessions and challenges; staff accounts use the existing staff-specific safeguards. Audit viewing records access and projects approved safe fields, excluding secrets, raw capabilities and personal reading records.

Migration 20 is additive: assignment/escalation and approval references, schedule revision binding, notification references/leases, policy documents/history and owned receipts. Composite SQL foreign keys retain tenant ownership. One partial unique index permits only one pending publication job per release. Old migration and submission immutability tests remain in place.

## Page work and verification

The page inventory includes public templates and taxonomy/location/city/newsroom/article samples; all auth pages; Reader pages; all client settings, release list/new/detail/editor/preview/version/report pages; anonymous preview; staff security/invitation, queue, review and six admin panels; and 404. The browser audit runs at 390, 768 and 1280 pixels, checks landmarks, heading count, overflow and WCAG 2/2.1 A/AA axe rules, and captures screenshots outside the repository. The original desktop/mobile suites remain present. Editor steps are checked separately at each audit width.

Shared changes cover compact mobile navigation, active account tabs, labelled controls, readable form fields, minimum control heights, visible focus, skip navigation, wrapping content, table scrolling, responsive review comparisons and print styling. Audit findings fixed include an empty public-guidelines response, the active editor step's hover contrast, and a stale version-selector choice after returning from history. Test fixture groups remain isolated to preserve existing auth quotas.

Final command outcomes are recorded in STATUS.md. Automated accessibility checks and screenshot review do not replace assistive-technology, physical-device, cross-browser or hosted-environment validation.

## Start locally

Apply the normal README setup/migrations before running the API. From a second backend terminal, with the same ignored local environment:

```powershell
$env:NODE_ENV = 'development'
npm.cmd run start:worker
```

The worker does not run migrations. Stop it with Ctrl+C before stopping PostgreSQL/Redis. No production adapter, deployment or external distribution is enabled by this work.
