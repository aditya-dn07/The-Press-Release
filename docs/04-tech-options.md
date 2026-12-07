# Technical options for the Next.js foundation

Recommendation for approval under §§8, 10–13 and 14. Keep the existing App Router and TypeScript foundation. Put authenticated operations behind shared server-side services for Reader, Client and Admin. Give each person one application User ID, keep organisation memberships separately, and use one relational application database for workflows and reader records. A managed identity provider may hold credentials. Only server-side code should hold provider credentials or mint private asset URLs.

The comparisons below concern procurement and implementation. All providers remain candidates. Assess hosting region, subprocessors, retention/deletion, backup recovery, non-production environments, staffing and actual contract terms with the business before selection.

## Database and ORM · Phase 2

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Managed PostgreSQL + Prisma ORM | A declarative schema, migrations and typed client fit the TS team. Transactions and database constraints can enforce bookmark uniqueness, organisation relationships and immutable submission references. | Adds client generation and driver configuration. Size connection pools for concurrent Next processes and workers. Inspect migration SQL, exercise a failed migration and restore a backup in isolation. [Prisma connection guidance](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections) |
| Managed PostgreSQL + Drizzle ORM/Kit | Typed SQL-oriented access leaves joins, indexes, conditional updates and migrations visible to reviewers. Useful for queue reads and aggregate reader reports. | Requires SQL and migration-review skills. The team owns query scoping and locking details. Prove that simultaneous saves and conflicting version updates enforce the same invariants as sequential writes. [Drizzle PostgreSQL setup](https://orm.drizzle.team/docs/get-started/postgresql-new) |

**Evaluation.** Ask each option to migrate an empty database, enforce a unique user/article pair, reject unauthorised organisation access and roll back an interrupted business transaction. Keep one release record with versioned content. Use UTC instants for audit/publication and retain the entered timezone for schedules.

## Authentication, RBAC and staff MFA · Phase 2

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Supabase Auth with PostgreSQL memberships | One identity across panels, MFA assurance levels and a natural fit if the same PostgreSQL deployment hosts application data. Row policies can reinforce server-side checks. | The team must correctly apply session verification, MFA level, revocation and membership checks on every protected operation. Privileged DB credentials can bypass row policies. Exercise suspension and recovery with an existing staff session. [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa) |
| Auth0 Universal Login with application memberships | Hosted identity lifecycle, role-based permissions and configurable MFA challenges for staff. Keeps credential administration separate from editorial operations. | Tenant configuration, factor availability and contract tier need review. Stored token roles can become stale. Map the provider subject to one internal user, verify session assurance, and check current application membership at access time. [Auth0 RBAC](https://auth0.com/docs/manage-users/access-control/rbac) · [MFA policies](https://auth0.com/docs/secure/multi-factor-authentication/customize-mfa/customize-mfa-selection-universal-login) |

**Evaluation.** Require verified email, recovery, secure sessions and role-specific MFA for editors/admins. Prove a save resumes after login, unverified staff assurance denies admin access, a reader cannot grant client access, and approved publisher activation retains the same User ID. Test revocation during an active session.

## Media storage · Phase 2 foundation, Phase 4 uploads

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Amazon S3 | Expiring, operation-specific presigned requests allow the browser to upload directly after the application authorises an organisation-owned asset key. Separate private staging and published delivery paths. | IAM, bucket lifecycle and public delivery configuration require an owner. A leaked live presigned URL grants temporary access and reused keys can overwrite assets. Use unique keys, validate uploaded contents before release and test expiry. [S3 presigned access](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) |
| Cloudflare R2 | S3-compatible presigned GET/PUT permits the same basic Next.js upload flow. An owned publication domain can serve approved public variants. | Presigned requests use the S3 API domain. Plan private preview and public caching separately. Test CORS, content verification and withdrawal/purge on the intended delivery domain. [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) |

**Evaluation.** In both options the DB stores ownership, object key, MIME/size, caption, alt text, rights declaration and release/version link. Validate uploads server-side, scan where available and expose only assets authorised for the current revision. Check unauthenticated draft media access, reuse across releases and withdrawal of the last public reference.

## Scheduler and queue · architecture in Phase 2, publication in Phase 6

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Graphile Worker on PostgreSQL | A Node worker can enrol a job in the same DB transaction as the schedule. Supports future run times, retries and job keys. Useful if an always-on worker is available. | Requires a supervised worker and database capacity. A job key alone cannot prevent a locked or completed job from running again. Guard the publication transaction with revision, status and a durable uniqueness constraint. [SQL scheduling](https://worker.graphile.org/docs/sql-add-job) · [job-key behaviour](https://worker.graphile.org/docs/job-key) |
| Amazon EventBridge Scheduler → SQS → worker | Managed one-time schedules separate the timer from Next.js requests. A durable consumer can retry publication and route exhausted work to operations. | Adds cross-service configuration and failure paths. A committed DB schedule and an external timer can diverge. Use a transactional outbox, reconciliation and a worker check against the current schedule ID. Assess delivery precision against approved operating rules. [EventBridge schedules](https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-schedule.html) · [SQS dead-letter queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) |

**Evaluation.** Pass repeat delivery, cancellation racing the worker, restart after DB commit, a past date and both Auckland daylight-saving transitions. Recheck the exact approved version when executing. Keep one publication and one logical notification per event and record attempts, errors and operator recovery.

## Email provider · Phase 2 transactional, later consent-based campaigns

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Postmark | Separate transactional and broadcast message streams fit account verification/reset, review notices and later opt-in newsletters. Simple server API and message tracking. | Requires verified sender setup and stream/template discipline. A misrouted broadcast could ignore preferences. Test suppression, opt-out, delivery event reconciliation and retries before enabling a campaign. [Postmark message streams](https://postmarkapp.com/message-streams) |
| Amazon SES | Managed sending with regional configuration fits teams already operating AWS. App-owned templates and delivery records give control over workflow notifications. | More work for sending configuration, event processing and bounce handling. Sandbox limits and regional production approval affect rollout. Prove delivery with test recipients before relying on identity emails. [SES sandbox and production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) |

**Evaluation.** Commit the notification intent with its domain event, record send status and provider reference, and handle retries without duplicate logical sends. Separate marketing opt-in/withdrawal from essential account mail. Confirm which system owns verification/reset templates to avoid sending twice.

## Payments, NZD and GST · Phase 7

| Option | Advantages for this project | Costs, risks and checks |
|---|---|---|
| Stripe Checkout | Hosted checkout can take an NZD order from a server-created session. Webhook events support confirmation and reconciliation without handling card details in the application. | Confirm supported methods and NZD settlement for the merchant account. Verify webhook signatures, amount, currency and order. Deduplicate events and handle retries/out-of-order delivery before issuing credit. Review optional tax/invoicing configuration with Finance. [Checkout](https://docs.stripe.com/payments/checkout) · [currencies](https://docs.stripe.com/currencies) · [webhooks](https://docs.stripe.com/webhooks) |
| Windcave Hosted Payment Page | REST sessions support a hosted redirect and NZD amounts. A merchant reference and authenticated session query can tie payment outcomes back to an order. | Confirm acquiring arrangements, supported methods, refund access, settlement files and merchant test credentials. Re-query the hosted session server-side on notification/return and match details before crediting the order. Finance must map records to invoices. [Windcave hosted payment flow](https://www.windcave.com/developer-e-commerce-api-rest) · [REST API reference](https://docs.windcave.com/api/) |

**Evaluation.** Both require approved NZD catalogue values, GST treatment/display, taxable supply information, refunds and adjustment rules. The provider receipt is one input to reconciliation. Store the order’s approved tax breakdown, invoice/credit note, provider reference and credit ledger entries. In sandbox reconcile success, decline, cancelled checkout, replayed notification, partial/complete refund where supported and settlement discrepancies. Accounting sign-off governs the invoice design. [Inland Revenue taxable supply information](https://www.ird.govt.nz/gst/tax-invoices-for-gst)

## Decision sequence

1. Confirm identity/hosting constraints, region, support owner and recovery requirements. Compare database/ORM and auth together using organisation isolation and the same-account activation test.
2. Review the private-media and transactional-email choices before their Phase 2 health checks. Validate the worker hosting model before queue procurement.
3. Select a scheduler only after confirming reliability, operating hours and recovery ownership. Select payments after the business approves NZD/GST and ledger rules. Scope Phases 2–6 around owned-site publication.
