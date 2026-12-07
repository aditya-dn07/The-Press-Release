# ADR-005 · Transactional email

**Status** · Proposed – no implementation

## Context

V3 proposes Resend for verification and workflow messages. **Superseded by V3:** the provider-open transactional sender shortlist.

## Options

Use Resend for backend-owned notices. If the identity provider sends verification and recovery itself, split responsibility by message type and keep a single sender for each event.

## Decision

Store notification intent with the domain event, then deliver from a controlled backend process. Keep Resend credentials private. Use per-event/provider idempotency keys and persist the durable logical send outcome. Agree sender domain ownership and separate staging recipients before enabling sends.

## Consequences

Separate required service mail from optional marketing. Newsletter consent starts off, requires an affirmative choice and can be withdrawn. Use an allowlisted test recipient set in staging. Restrict provider IDs and recipient data to the appropriate records.

## Risks and verification

Confirm processing location, data handling, retry window, suppressions and delivery events. Test repeated requests, uncertain send outcomes, bounce handling and opt-out. An accepted API request is not evidence of mailbox delivery.

## Official documentation

Checked 7 December 2026. [Resend idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys)

Deferred to Phase 7; Stripe proposed in spec V3.
