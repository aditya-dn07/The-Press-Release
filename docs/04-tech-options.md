# Technical choices and remaining options

**Superseded by V3:** the Phase 0 provider-open shortlist and the Phase 2A Drizzle choice. For historical comparisons see this file at `6eb767c`. V3 selects a deployment architecture; contracts, regions, plan eligibility and staging behaviour still require confirmation.

| Area | V3 choice or options still open | Decision test |
|---|---|---|
| Web and API | Next.js on Vercel renders one public site and three panels; NestJS REST on Render owns data, sessions, policy and health. Independent roots and locks. | Verify isolated staging roots, deployment order, API compatibility and path filters. [Deployment](adr/ADR-007-deployment-and-environments.md) |
| Database | Render PostgreSQL with Prisma and reviewed SQL. Declarative relations plus SQL-only invariants support versioned publication and private reader data. | Verify compatible runtime pins, concurrent constraints, connection budget, approved region and restore on the intended plan. [Database](adr/ADR-001-database-and-orm.md) |
| Identity | Compare Better Auth with owned credentials against hosted Auth0 identity and backend-issued sessions. Trade control and operational responsibility against provider configuration and cost. | Demonstrate verified email, recovery, personal staff accounts/MFA, revocation, tenant scope and preservation of bookmarks after activation. [Auth](adr/ADR-002-authentication.md) |
| Session topology | Same-site custom domains, same-origin proxy or direct cross-site credentialed requests. Domain control and authenticated server rendering affect the choice. | Test browser restrictions, CSRF, cookie scope and SSR before accepting. [Domains](adr/ADR-006-cross-origin-sessions-and-domains.md) |
| Media | S3-compatible storage. Operator, region and private delivery policy remain open. | Check upload authorisation, object validation, draft privacy, expiry and withdrawal. [Media](adr/ADR-003-media-storage.md) |
| Jobs | Render Key Value with BullMQ and a separate backend worker. Phase 2 design, Phase 6 execution. | Test outbox reconciliation, retries, deduplication, cancellation and both NZ clock changes. [Jobs](adr/ADR-004-scheduler-queue.md) |
| Email | Resend proposed for transactional notices. The identity provider may own credential emails. | Confirm sender, region, consent separation, duplicate suppression and staging test recipients. [Email](adr/ADR-005-transactional-email.md) |

Deferred to Phase 7; Stripe proposed in spec V3
