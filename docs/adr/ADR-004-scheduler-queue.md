# ADR-004 · Publication jobs

**Status** · Proposed – no implementation

## Context

V3 specifies a Render Key Value queue and a separate worker. **Superseded by V3:** the open selection between database polling and hosted schedulers. §11D includes a staging worker yet assigns worker execution to Phase 6.

## Options

Design the service boundaries now and provision the worker in Phase 6; alternatively bring up an isolated staging queue earlier if the owner requires it. Neither option enables publication during foundation.

## Decision

Propose BullMQ backed by private Render Key Value. Use one backend root, a separate `npm run start:worker` process and a scoped service identity. The worker never migrates. Store current schedule/approved revision and an outbox entry atomically in PostgreSQL. Queue opaque job references using UTC due times.

## Consequences

Workers can retry after failure. Recheck approval, schedule identity, cancellation, revision and due time inside the publication transaction. Enforce one publication per logical event; reconcile missing enqueues from the outbox. User-facing time defaults to Pacific/Auckland.

## Risks and verification

Validate persistence, memory/eviction policy, connection budgets, at-least-once processing, retries and recovery on the selected plan. Test crash after commit, delayed delivery, repeated/superseded jobs and NZ clock changes. Scope and funding of any foundation staging infrastructure remain open.

## Official documentation

Checked 7 December 2026. [Render Key Value](https://render.com/docs/key-value) · [BullMQ connections](https://docs.bullmq.io/guide/connections)
