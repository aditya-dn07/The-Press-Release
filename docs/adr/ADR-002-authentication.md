# ADR-002 · Authentication, RBAC and MFA

**Status** · Proposed – no implementation in this PR

## Context

One person can read privately and act for an organisation. Editors and Administrators require named MFA sessions. Revocation must reach already signed-in users.

## Options

Supabase Auth with session assurance plus database memberships; Auth0 with hosted authentication plus local user and membership mapping.

## Decision

Defer vendor selection. Propose issuer/subject mapped to one internal user, application-owned grants, secure session lifecycle and per-request staff MFA checks. Owner-granted submit and individually granted Editor publish are scoped exceptions.

## Consequences

PR 2.2 must prove login, verification, expiry, recovery, suspension, MFA, same-account activation and ownership isolation against two organisations.

## Risks

Stale token roles and account linking could expose other organisations. Require fresh grant checks and explicit recovery authority.

## Official documentation

Checked 7 December 2026. [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa) · [Auth0 MFA](https://auth0.com/docs/secure/multi-factor-authentication)
