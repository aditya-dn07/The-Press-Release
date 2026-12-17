# Authentication deployment and operator configuration

17 December 2026.

## Sign-in addresses

- Readers sign in at `/login` and open `/reader`. The `/reader/login` alias redirects to `/login`.
- Publishers sign in at `/publisher/login` with the same verified account. Members open `/publisher`. Accounts without a membership continue to `/publisher/start`. Publisher logout returns to `/publisher/login`.
- Old `/client` links redirect to the equivalent `/publisher` pages. Requests to `/api/client` keep the existing API and membership checks.
- Registration: `/register`, followed by the email verification link.
- Administrator / editor account: `/admin/login`.
- Environment-managed owner with `ADMIN_REQUIRE_MFA=false`: ID/password directly to `/admin`; no email or authenticator code.
- Other staff: `/staff/mfa`, then `/admin`.
- Admin logout returns to `/admin/login`. Staff invitations use this entry too.

The staff form uses a separate backend endpoint. Verified Reader accounts cannot sign in through it. At the owner's explicit request, the configured environment-managed Administrator can use password-only access. The serving API must have `ADMIN_ENV_ENABLED=true`, `ADMIN_REQUIRE_MFA=false` and the matching `ADMIN_EMAIL`. An active Administrator grant must already exist when the password session is created. The session remains honestly labelled `assuranceLevel=password`, with no fabricated MFA timestamp. Other staff keep their MFA requirement. Public registration still verifies email.

## Direct publisher access

1. In the administrator sidebar open **Publishers** and choose **Add publisher**.
2. Enter the organisation, owner name, email address and a unique password of at least 12 characters. Confirm the email with the owner before granting access.
3. Select **Create publisher**. A new account and verified organisation are created together. No verification message is sent. Share the password privately and direct the owner to `/publisher/login`. Existing accounts cannot be overwritten.
4. Use **View articles** to see that organisation’s drafts, submissions and published articles. The publisher sees their own organisation’s list at `/publisher/releases`.
5. To correct a story, choose **Read & edit**, then **Edit article**. Add a change note and preview the result. **Publish changes** updates a published article at its existing URL. Approved or scheduled stories return to review on save.

## Live verification on 16 December 2026

- Commit `aef101c` is deployed on Vercel and Render. Public sign-in, registration, staff sign-in and API readiness return 200.
- Brevo phone verification and the `aditya@digitalneighbour.nz` sender verification are complete.
- The Render backend now uses `MAIL_TRANSPORT=brevo`, `MAIL_FROM=aditya@digitalneighbour.nz` and a private `BREVO_API_KEY`. The key has Restricted access to Transactional email only and expires on 16 December 2027, or after 90 days unused. Other Brevo resource permissions are disabled.
- The live browser registration test delivered a verification email to an operator-owned QA alias. Its link verified the account. Reader login, the protected Reader dashboard and logout passed. The same verified Reader was denied at `/admin/login`.
- Delivery limitation: this message arrived in Gmail Spam. Its headers showed SPF/DKIM pass but DMARC fail because the visible From domain remained `digitalneighbour.nz` while DKIM used a Brevo domain. The documented temporary sender replacement was not applied to this test message. Do not claim authenticated custom-domain delivery or guaranteed inbox placement.
- At the initial 16 December check, Render had no `ADMIN_*` settings and local credentials were rejected. The production owner setup and successful follow-up are recorded below.

No DNS records, existing database credentials, gateway secrets or MFA encryption keys were changed. Production mail secrets are not copied into the repository or the local development outbox configuration.

## Live owner verification on 17 December 2026

- The original Render deployment `dep-dchkeiqvcj2c73camlp0` verified the environment-managed owner with `ADMIN_ENV_ENABLED=true` and `ADMIN_REQUIRE_MFA=false`. The current sign-in ID comes from Render's `ADMIN_EMAIL`.
- With the owner's specific approval, the existing Render password was used privately on the canonical site's `/admin/login`. It opened `/admin` directly and displayed **Password protected**; no verification-code screen appeared.
- The live Security page confirmed that email verification and authenticator codes are not required for this owner. Logout returned to `/admin/login`.
- Chrome had previously autofilled a different Reader account. Use the configured administrator ID and its exact saved password. The form now uses separate administrator autocomplete fields and an accessible SVG show/hide password control, also shared by Reader sign-in, registration and password reset.
- A genuine 401 retains the neutral credential error. Service, network and accepted-login/session failures receive distinct retry messages.

The production password is not written to source, logs, screenshots or local environment files. Password-only access remains limited to the configured owner; other staff still require MFA.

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

Brevo documents automatic sender-domain replacement while a custom domain is unauthenticated: `brevosend.com` for marketing and `t-sender-sib.com` for transactional messages. Actual message headers must be checked: the live test above retained the custom From address and failed DMARC. Account and sender verification, provider approval and sending limits still apply. No paid resource was provisioned by this change.

Do not use Resend's default `onboarding@resend.dev` to claim public registration works. It is restricted to the Resend account's own email. Existing `resend`, local outbox and explicitly disabled modes remain supported.

## Environment-managed administrator

These settings belong only in `backend/.env` locally or the existing Render API's private environment. Never set them on Vercel or prefix them with `NEXT_PUBLIC_`.

| Variable | Meaning |
|---|---|
| `ADMIN_ENV_ENABLED` | Explicit opt-in: `true` enables synchronisation at backend startup. Default `false`. |
| `ADMIN_REQUIRE_MFA` | Set `false` for the requested owner ID/password-only login. Default `true` preserves the existing staff policy. Applies only to the configured active Administrator. |
| `ADMIN_EMAIL` | Operator-controlled administrator sign-in email. |
| `ADMIN_ACCOUNT_EMAIL` | Optional. Pin an already managed owner's original account address when the requested sign-in ID is also used by a Reader. Leave empty for standard email changes. |
| `ADMIN_PASSWORD` | Private password, 12-256 characters. |
| `ADMIN_NAME` | Display name; defaults to Site Administrator. |

On an empty administrator setup, the configured operator account is created with an Argon2id password hash. Its email is trusted as an out-of-band operator identity; this does not verify public registrations. An existing eligible Administrator can be adopted. An existing Reader, suspended account or unrelated existing Administrator cannot be taken over.

For a shared login address, deploy the supporting backend first. Set `ADMIN_ACCOUNT_EMAIL` to the existing managed account email and `ADMIN_EMAIL` to the desired staff sign-in email together. The staff sign-in form checks only the owner's password. Reader login and recovery continue to use the Reader's own record. The original account email remains the owner contact and cannot be used to sign in. Staff invitations to the shared address are blocked. A keyed fingerprint in the audit history detects login changes and invalidates only the owner's sessions and outstanding challenges. To revert, restore the original `ADMIN_EMAIL` and clear the pin together.

Changing the configured email or password and restarting updates that same account, revokes its sessions and outstanding challenges, and writes an audit entry containing changed field names only. Passwords, hashes and email values are not copied into audit events. An unchanged configuration does not rewrite its hash or revoke sessions. An existing MFA factor is retained but is not required while this owner's password-only policy is enabled.

The owner policy is checked against the current email, active Administrator grant and session creation time on every protected request, including sensitive administration actions. It never promotes a Reader or exempts another Administrator/editor. Secure cookies, CSRF, exact origins, account-status checks, rate limits and role permissions still apply. At the owner's request, the informational Security tab is omitted for password-only owners; `/admin/security` and `/staff/mfa` redirect that authenticated owner to the dashboard. Staff who require MFA retain their Security verification page.

## Admin operations follow-up

- The signed-in staff account's role, status and recovery controls are disabled, matching the existing API self-action restrictions. Other staff accounts retain their management controls.
- Staff invitations default to Editor. The invitation feedback describes checking inbox/spam and does not assume a local mail transport.
- Approved new operation: `DELETE /admin/taxonomy/:kind/:id` removes an unused industry, region, city, topic or tag after confirmation. Existing slugs remain immutable when editing.
- Releases, saved release-version references, reader follows, organisation profile selections and child cities prevent category deletion. Historical release versions stay intact. A used category returns a clear conflict message; unrelated database errors remain sanitised.
- The endpoint retains administrator permission, CSRF, origin validation and audit recording. Row locking also protects concurrent follows and organisation profile updates. No database migration, new dependency or new environment setting is required.
- Server staff reads have a bounded deadline and share context reads only within the current server render. Admin error boundaries use the framework's refetching retry callback; suspended navigation includes a native dashboard link that works before hydration.
- Deletion is permanent. Production verification uses clearly named QA records and requires confirmation for their final removal; populated staff, organisation and release workflows are exercised in disposable local browser fixtures.

A suspended owner or revoked Administrator grant is not restored automatically. Resolve access through the existing administrator/recovery procedures. Tests disable automatic environment administration and use disposable database credentials.

The existing local credential values were retained in the ignored backend environment under the new names. Production credentials must be entered privately in Render; they are not copied from local development automatically.

## Deployment sequence

1. Run backend lint, typecheck, unit/integration tests, frontend lint/typecheck/build and authentication browser journeys.
2. Push the reviewed code to the existing repository's `main` branch.
3. Confirm the connected Vercel and Render deployments use that commit.
4. Save the explicit additional origin and private mail/admin settings on the existing Render service.
5. Redeploy with the saved runtime environment. Do not replace database, gateway or MFA encryption secrets.
6. Verify public readiness, registration email delivery/verification, Reader login/logout, direct owner password login, admin actions and logout. Test MFA separately for other staff.

References: [Brevo sender replacement and alignment](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders), [Brevo transactional API](https://developers.brevo.com/reference/send-transac-email), [Render environment settings](https://render.com/docs/configure-environment-variables).
