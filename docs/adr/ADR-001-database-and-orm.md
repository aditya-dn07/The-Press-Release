# ADR-001 · Render PostgreSQL and Prisma

**Status** · Selected in spec V3 – cost and plan pending

## Context

The API, future worker and migration executor need a consistent database for publication, membership and private reader records. **Superseded by V3:** the root-level Drizzle experiment and assumed Sydney location. See the [archive inventory](../18-phase-2a-archive-note.md).

## Options

V3 selects managed Render PostgreSQL with Prisma. Application-declared constraints cover ordinary relational integrity. Reviewed PostgreSQL SQL covers invariants that need database-specific behaviour. An alternate provider/region requires an owner decision if residency or recovery cannot be met.

## Decision

Keep `backend/prisma/schema.prisma` and committed migrations together. Use database-generated UUID v4 primary keys, natural unique slugs, explicit organisation FKs and `timestamptz` instants. UTC throughout persistence, Pacific/Auckland for default NZ display. Generate migrations in development, inspect and hand-edit SQL before first application. Apply existing, forward-only migrations with `npx prisma migrate deploy` through exactly one controlled executor. No migration on worker or frontend start.

## Consequences

Propose NestJS 12.x and matching Prisma CLI/Client 7.x patches with Node 24.18.0. The Prisma 7 requirements include Node ^24.0.0 and Nest 12 CLI requires at least 24.15 on the 24 line. Use an ESM-compatible build and the PostgreSQL driver adapter supported by the pinned Prisma version. Node 24.18.0 was observed locally. Pin and test the package patches on the target OS during scaffold review. Use a single reusable client/pool per long-lived process, bounded acquisition/connection timeouts, shutdown hooks and a total pool budget across API replicas, future workers and migration connections. Keep connection strings backend-only.

Standard composite uniqueness belongs in the schema. Put partial unique indexes, CHECK constraints, immutable submitted snapshots and append-only audit enforcement (triggers and restricted DB roles) in reviewed SQL. This avoids relying on preview index support. Verify the resulting catalog and denied writes under the runtime role. See [model](../12-data-model.md).

## Risks and verification

Select a plan with appropriate backups/PITR, confirm plan-specific recovery window and limits, and restore isolated synthetic data before promotion. Render lists Oregon, Ohio, Virginia, Frankfurt and Singapore. NZ/AU residency remains unresolved. Ask the adviser about primary storage, backups, support and subprocessors before live data. Measure Vercel-to-API and API-to-DB latency in the approved regions. No runtime integration or restore has been exercised here.

## Official documentation

Checked 7 December 2026. [NestJS migration/runtime](https://docs.nestjs.com/migration-guide) · [Prisma system requirements](https://www.prisma.io/docs/orm/reference/system-requirements) · [Migrations](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production) · [Index support](https://www.prisma.io/docs/orm/prisma-schema/data-model/indexes) · [Connection pools](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool) · [Render regions](https://render.com/docs/regions) · [Render backups](https://render.com/docs/postgresql-backups)
