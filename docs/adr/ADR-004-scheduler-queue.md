# ADR-004 · Scheduler and queue

**Status** · Proposed – no implementation in this PR

## Context

An approved revision must publish once logically, including after a crash, cancellation or NZ daylight-saving transition.

## Options

Graphile Worker with PostgreSQL; managed EventBridge Scheduler with a durable consumer.

## Decision

Defer provider selection. Plan a DB-backed schedule intent, revision-bound idempotency key, cancellation state and worker-side approval check under lock.

## Consequences

Store a UTC instant and entered timezone. Reconcile due jobs, track retry outcomes and release a single publication receipt.

## Risks

A timer may fire after cancellation. The database transaction must verify current schedule, due time and version before changing visibility.

## Official documentation

Checked 7 December 2026. [Graphile Worker job API](https://worker.graphile.org/docs/sql-add-job) · [EventBridge Scheduler](https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html)
