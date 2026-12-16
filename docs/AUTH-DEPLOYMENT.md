# Authentication deployment and operator configuration

16 December 2026.

## Sign-in addresses

- Public Reader / publisher account: `/login`.
- Registration: `/register`, followed by the email verification link.
- Administrator / editor account: `/admin/login`.
- Staff second factor: `/staff/mfa`, then `/admin`.
- Admin logout returns to `/admin/login`. Staff invitations use this entry too.

The staff form uses a separate backend endpoint. Verified Reader accounts cannot sign in through it. Staff password sessions remain restricted until MFA succeeds. Normal account sign-in remains compatible with existing accounts.

## Why hosted registration failed

- Render's API was Live and `/health/ready` returned 200.
- `MAIL_TRANSPORT=disabled` deliberately returned 503 before creating an account or issuing mail-dependent challenges.
- The Resend sender `updates.digitalneighbour.nz` failed verification because its three required DNS records were missing. There was no configured Resend sending key.
- Render trusted the canonical `frontend-zeta-lemon-44.vercel.app` origin. The owner was using `frontend-aditya-6748.vercel.app`, another hostname. Requests from another origin were rejected.
- The latter hostname was also protected by Vercel Authentication for anonymous requests; it is not the project's public Production domain. Use the Production domain for public registration.

## Exact frontend origins

Keep `FRONTEND_URL` as the canonical site origin, used in verification and recovery links. `SITE_URL` on Vercel should match it.

For a second intentionally supported origin, add `FRONTEND_ALLOWED_ORIGINS` to Render. It is a comma-separated list of complete origins. CORS and write-origin validation use the same exact list. Paths, credentials, wildcard domains and arbitrary preview origins are rejected.

The currently requested additional hostname is `https://frontend-aditya-6748.vercel.app`. This does not remove Vercel's deployment protection from that hostname.

## Temporary email sender without custom DNS access

The owner does not have domain/DNS access and requested a temporary alternative. The backend now supports `MAIL_TRANSPORT=brevo` with:

- `BREVO_API_KEY`: a private key saved only on the Render API.
- `MAIL_FROM`: the individual sender email verified in the Brevo account.
- A Brevo account with transactional sending enabled.

Brevo documents automatic sender-domain replacement with its `brevosend.com` domain while a custom domain is unauthenticated. Account and sender verification must still be completed; the adapter does not bypass provider approval or sending limits. Verify delivery to another recipient before calling public registration operational. No paid plan is required by the application, and no paid resource is provisioned by this change.

Do not use Resend's default `onboarding@resend.dev` to claim public registration works. It is restricted to the Resend account's own email. Existing `resend`, local outbox and explicitly disabled modes remain supported.

## Environment-managed administrator

These settings belong only in `backend/.env` locally or the existing Render API's private environment. Never set them on Vercel or prefix them with `NEXT_PUBLIC_`.

| Variable | Meaning |
|---|---|
| `ADMIN_ENV_ENABLED` | Explicit opt-in: `true` enables synchronisation at backend startup. Default `false`. |
| `ADMIN_EMAIL` | Operator-controlled administrator sign-in email. |
| `ADMIN_PASSWORD` | Private password, 12-256 characters. |
| `ADMIN_NAME` | Display name; defaults to Site Administrator. |

On an empty administrator setup, the configured operator account is created with an Argon2id password hash. Its email is trusted as an out-of-band operator identity; this does not verify public registrations. An existing eligible Administrator can be adopted. An existing Reader, suspended account or unrelated existing Administrator cannot be taken over.

After enrolment, the environment-managed account keeps its MFA factor. Changing the configured email or password and restarting updates that same account, revokes its sessions and outstanding challenges, and writes an audit entry containing changed field names only. Passwords, hashes and email values are not copied into audit events. An unchanged configuration does not rewrite its hash or revoke sessions.

A suspended owner or revoked Administrator grant is not restored automatically. Resolve access through the existing administrator/recovery procedures. Tests disable automatic environment administration and use disposable database credentials.

The existing local credential values were retained in the ignored backend environment under the new names. Production credentials must be entered privately in Render; they are not copied from local development automatically.

## Deployment sequence

1. Run backend lint, typecheck, unit/integration tests, frontend lint/typecheck/build and authentication browser journeys.
2. Push the reviewed code to the existing repository's `main` branch.
3. Confirm the connected Vercel and Render deployments use that commit.
4. Save the explicit additional origin and private mail/admin settings on the existing Render service.
5. Redeploy with the saved runtime environment. Do not replace database, gateway or MFA encryption secrets.
6. Verify public readiness, registration email delivery/verification, Reader login/logout, administrator password login, MFA and admin logout.

References: [Brevo temporary sender domains](https://help.brevo.com/hc/en-us/articles/16045394674066-Troubleshooting-Domain-authentication), [Brevo transactional API](https://developers.brevo.com/reference/send-transac-email), [Render environment settings](https://render.com/docs/configure-environment-variables).
