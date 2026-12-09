# ADR-002 · Authentication, RBAC and staff MFA

**Status** · Provisionally approved – pending owner confirmation, subject to spike result

## Context

One person can read and publish under the same user ID. NestJS owns the session and evaluates permissions. **Superseded by V3:** the framework-neutral authentication shortlist for an undivided application.

## Options

| Candidate | Fit | Dependency or trade-off |
|---|---|---|
| Better Auth with Nest integration | Application-operated identity, verification and second-factor flows. Configure reviewed Argon2id hashing for local passwords. | Nest adapter is community maintained. Confirm compatibility with chosen runtime/HTTP adapter, recovery, hash configuration and server session revocation. Team runs credential operations. |
| Auth0 hosted identity + Nest session | Provider-managed credential hashing, verified email and MFA enforcement. Backend exchanges the provider identity for its own revocable session. | Confirm factor/recovery availability, costs, region and evidence of a completed staff challenge. Map issuer/subject to one stable user. |

## Decision

Owner selects after comparing recovery operations, privacy, cost and integration evidence. Backend sets Secure, HttpOnly opaque session cookies with the domain/SameSite policy in ADR-006. Rotate on login or privilege change, revoke on logout, suspension and recovery. Use expiring, single-use verification links and rate-limited recovery, and deny privileged access before verification. Provision staff individually by invitation, require staff MFA, and invalidate affected sessions after a password reset. Use Nest guards for authentication and coarse permissions; services recheck current org/member grants and MFA on sensitive actions.

## Consequences

The frontend can display an affordance based on capabilities. Each API request still resolves the session subject and checks scope. Protect cookie-authenticated changes with explicit trusted origins and a CSRF token bound to the session. Publisher activation attaches membership without duplicating identity or bookmarks.

## Risks and verification

Before acceptance test email verification, recovery and factor reset, session fixation/rotation, expiry, revoked access, stale roles, cross-origin form submissions and direct API denial for staff without MFA. Confirm that named Editor publication exceptions do not expand schedule/withdraw authority.

## Official documentation

Checked 7 December 2026. [Nest authorisation](https://docs.nestjs.com/security/authorization) · [Better Auth Nest integration](https://better-auth.com/docs/integrations/nestjs) · [Email/password](https://better-auth.com/docs/authentication/email-password) · [Two-factor authentication](https://better-auth.com/docs/plugins/2fa) · [Auth0 MFA](https://auth0.com/docs/secure/multi-factor-authentication)

## 2.2a gate · STOP

Better Auth is a conditional preference only. Verification replay returned success, and PostgreSQL persistence and account-status enforcement remain blocked. See the [spike evidence](../25-auth-spike-report.md). Owner must explicitly select hashing and approve any change to the single-use contract or fallback before implementation.

## Single authorized retest · 9 December 2026

**Status: Provisionally approved - pending owner confirmation** applies to the conditional owner preference. The condition failed. Gate J left a database session row when a login audit insert failed. Strict application-owned POST challenge consumption passed on PostgreSQL. The installed scrypt profile did not match the reviewed OWASP profiles; the spike used benchmarked Argon2id. No production library was approved. Owner decision required on the [fallback brief](../27-auth-fallback-brief.md).
