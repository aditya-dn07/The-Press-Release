# ADR-005 · Transactional email

**Status** · Proposed – no implementation in this PR

## Context

Verification, recovery and editorial notices serve different purposes from marketing. Reader newsletter consent defaults off.

## Options

Postmark transactional streams; Amazon SES with verified sender identity and production access review.

## Decision

Defer provider selection. Plan recipient-scoped events with a durable send intent, idempotency key, verified callback and suppression handling. Keep owner-approved consent separate from account mail.

## Consequences

PR 2.2 needs an agreed test-only verification/recovery mail path; production sending awaits sender and privacy approval.

## Risks

Avoid duplicate messages, leakage through logs, exposing reset tokens and sending marketing after withdrawal.

## Official documentation

Checked 7 December 2026. [Postmark message streams](https://postmarkapp.com/message-streams) · [SES production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)

Payments: Deferred to Phase 7.
