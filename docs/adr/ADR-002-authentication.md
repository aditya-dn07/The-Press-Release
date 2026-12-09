# ADR-002 · Authentication, RBAC and staff MFA

**Status** · Thin custom NestJS identity (not a third-party auth library), owner-selected and implemented locally in `6ab99d8`. At b3a15d2 no real MFA flow exists. Current closeout provisionally authorises TOTP/backup codes on that layer; staff authority, recovery and fresh-MFA policy remain open. Later Better Auth status paragraphs are historical failed conditions, not active approval. [Review](../30-identity-and-bootstrap-review.md)

## Context

One person can read and publish under the same user ID. NestJS owns the session and evaluates permissions. **Superseded by V3:** the framework-neutral authentication shortlist for an undivided application.

## Historical candidates

| Candidate | Fit | Dependency or trade-off |
|---|---|---|
| Better Auth with Nest integration | Application-operated identity, verification and second-factor flows. Configure reviewed Argon2id hashing for local passwords. | Nest adapter is community maintained. Confirm compatibility with chosen runtime/HTTP adapter, recovery, hash configuration and server session revocation. Team runs credential operations. |
| Auth0 hosted identity + Nest session | Provider-managed credential hashing, verified email and MFA enforcement. Backend exchanges the provider identity for its own revocable session. | Confirm factor/recovery availability, costs, region and evidence of a completed staff challenge. Map issuer/subject to one stable user. |

## Decision

Nest issues opaque sessions only to verified, active Readers. Argon2id uses 19,456 KiB, two iterations and parallelism one. New passwords must be 12–256 characters inclusive. Each sensitive action and its audit event commit in one PostgreSQL transaction. Login sets the cookie after commit. The local fault-injection test also checked the success path after restoring audit writes. [Verification](../26-pr-2-2a-verification.md) · [Proposed staff controls](../28-pr-2-2b-scope-and-decisions.md)

## Consequences

The frontend can display an affordance based on capabilities. Each API request still resolves the session subject and checks scope. Protect cookie-authenticated changes with explicit trusted origins and a CSRF token bound to the session. Publisher activation attaches membership without duplicating identity or bookmarks.

## Risks and verification

Before acceptance test email verification, recovery and factor reset, session fixation/rotation, expiry, revoked access, stale roles, cross-origin form submissions and direct API denial for staff without MFA. Confirm that named Editor publication exceptions do not expand schedule/withdraw authority.

## Official documentation

Checked 7 December 2026. [Nest authorisation](https://docs.nestjs.com/security/authorization) · [Better Auth Nest integration](https://better-auth.com/docs/integrations/nestjs) · [Email/password](https://better-auth.com/docs/authentication/email-password) · [Two-factor authentication](https://better-auth.com/docs/plugins/2fa) · [Auth0 MFA](https://auth0.com/docs/secure/multi-factor-authentication)

## Historical first Better Auth gate · STOP

Better Auth is a conditional preference only. Verification replay returned success, and PostgreSQL persistence and account-status enforcement remain blocked. See the [spike evidence](../25-auth-spike-report.md). Owner must explicitly select hashing and approve any change to the single-use contract or fallback before implementation.

## Single authorized retest · 9 December 2026

**Status: Provisionally approved - pending owner confirmation** applies to the conditional owner preference. The condition failed. Gate J left a database session row when a login audit insert failed. Strict application-owned POST challenge consumption passed on PostgreSQL. The installed scrypt profile did not match the reviewed OWASP profiles; the spike used benchmarked Argon2id. No production library was approved. The owner subsequently chose the thin NestJS fallback in the [decision brief](../27-auth-fallback-brief.md).
