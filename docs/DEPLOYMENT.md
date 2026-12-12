# GitHub-connected Vercel and Render deployment

12 December 2026. The owner authorised deployment using aditya@digitalneighbour.nz and explicitly requested pushing code before updating the existing GitHub-connected services. No new hosting project is needed.

## Verified targets and first push

- Repository: https://github.com/aditya-dn07/The-Press-Release, production branch main.
- Verified Phase 5/6/UI commit pushed by normal fast-forward: 08a9d545f688e6580e08c50d3930cc4c102b7e4a.
- Existing Vercel project: frontend, scope aditya-6748. The GitHub-triggered production deployment Dtu3aLS5n1A57yhy5Bo4fXJFkj46 was Ready in 23 seconds.
- Existing frontend URL used in the owner's browser: https://frontend-zeta-lemon-44.vercel.app.
- Existing Render API: The-Press-Release, service srv-dcebu0l9el5s73a731v0, Singapore, in My project / Production. API URL: https://the-press-release.onrender.com.
- Render account was verified as aditya@digitalneighbour.nz. Vercel currently displays primary email aditya@digitalneighbour.co.nz; no Vercel account email, ownership or permissions were changed.
- The separate Render project named The Press Release Backend is empty; the existing API is in My project. Unrelated commerce services/datastores were left untouched.

A Ready frontend build is not a working backend connection. The first live page showed Page temporarily unavailable. Render's auto-deploy ran yarn as its build command, then npm start / nest start, and exhausted its 256 MB Node heap while compiling during startup (exit 134). The existing service's build command was saved as npm ci --include=dev && npm run build, and its start command as npm run start:prod. Render confirmed a new build using the corrected command and successfully generated Prisma/compiled the backend. No environment variables or environment groups were configured on that API at inspection time. The corrected build completed successfully, then node dist/main.js exited with Invalid DATABASE_URL, confirming the next blocker is missing runtime configuration.

## Runtime configuration

Keep all credentials in hosting secrets. Never commit actual environment values or expose secrets through NEXT_PUBLIC_ variables. Do not pull production credentials over the local development environment.

| Backend / worker variable | Required configuration |
|---|---|
| NODE_ENV | production |
| PORT | Render web-service port; explicitly set a valid port for the worker's shared configuration |
| FRONTEND_URL | The one canonical frontend HTTPS origin |
| DATABASE_URL | Dedicated Neon PostgreSQL connection with TLS; use the direct endpoint for this long-running API/worker and migrations |
| REDIS_URL | Dedicated project Key Value connection, private DNS or authenticated TLS |
| AUTH_SECRET | Independently generated session/auth secret |
| MFA_ENCRYPTION_KEY | Independent 32-byte base64url key |
| GATEWAY_SECRET | Another independent 32-byte base64url key, identical only between this API and its Vercel frontend |
| COOKIE_SECURE | true |
| COOKIE_SAMESITE | Lax |
| MAIL_TRANSPORT | resend |
| RESEND_API_KEY | Sending credential entered privately in Render |
| MAIL_FROM | Sender on a domain verified in Resend |
| CONTACT_RECIPIENT | aditya@digitalneighbour.nz |
| SHOW_DEMO_CONTENT | false |
| MEDIA_STORAGE_DIRECTORY | Absolute path on persistent storage for durable uploads |

Frontend: PUBLIC_API_BASE_URL is https://the-press-release.onrender.com, SITE_URL is the canonical frontend HTTPS origin, and GATEWAY_SECRET matches the backend. No database credential belongs in the frontend.

Render roots and commands:

| Process | Root | Build | Start |
|---|---|---|---|
| Existing API | backend | npm ci --include=dev && npm run build | npm run start:prod |
| Separate publication worker | backend | npm ci --include=dev && npm run build | npm run start:worker |

Run npm run db:migrate:deploy exactly once in a controlled release step after verifying the new dedicated database target. A paid API's pre-deploy step can perform it. On a single free test instance, prepend the migration command to API startup only after DATABASE_URL is confirmed; never migrate an unrelated existing database. The worker does not run migrations. Normal demo/operator seeds deliberately refuse production. Real taxonomy and first-Administrator setup remain controlled operator work.

## Hosted adapters

Production Redis supports private DNS and rediss credentials/TLS. Development/test retain their existing loopback-only Redis restrictions. Readiness and the worker use ioredis with bounded health probes and the full connection URL; TLS validation is not disabled.

The Resend adapter uses its fixed HTTPS email API with a verified MAIL_FROM. All call sites await asynchronous delivery; notification state becomes sent only after provider acceptance, and failures retain the existing bounded retry state. Generic authentication challenge acknowledgements remain generic during a provider outage. No provider error body, authentication URL, key or message is logged. See [Resend send API](https://resend.com/docs/api-reference/emails/send-email).

On Vercel, the application uses native Next Proxy instead of the local custom Node entry. The gateway reads the platform-owned client address and signs the client/method/path/timestamp before forwarding. The API verifies that signature; caller forwarding headers are not accepted as production client identity. Request headers are described in [Vercel's official reference](https://vercel.com/docs/headers/request-headers).

A rewritten native preview can re-enter Proxy; only the authenticated render ticket matching both the rewritten route and platform client may continue to the normal renderer. Invalid caller headers cannot bypass capability validation. Private preview validation still performs one capability lookup against the existing quota. A successful gateway lookup creates a 30-second, single-use Redis render ticket, encrypted with AES-GCM under a purpose-derived gateway key and bound to the client. Next receives an opaque route/ticket, reads the private handoff using an authenticated backend request, and uses the original ArticleContent component. No body-sized request header or shared serverless global is required. Redis keys contain hashed tickets; values do not contain plaintext private preview data. The original local custom-entry path remains available and independently tested.

Serverless request-log infrastructure is outside the application's log filter. Hosted access-log handling, distributed limiter guarantees, backups, first-admin recovery and other operational release gates still require real environment validation.

## Database choice and access still required

- The owner subsequently requested Neon or Supabase, whichever fits this app. Neon PostgreSQL on the Free plan was selected because this app already has its own backend/authentication and needs a standard PostgreSQL database. No Render database will be created. Choose Singapore and PostgreSQL 17 if offered; verify the final console region/version before provisioning. The Neon console currently requires sign-in with the owner's .nz account.
- Neon Free has usage limits and scales to zero when idle; validate first-request connection latency against the existing bounded database readiness/request timeouts. This is not a promise of unlimited always-on capacity. See [Neon Free storage announcement](https://neon.com/blog/neon-free-plan-1-gb-per-project) and [Neon plans](https://neon.com/docs/introduction/plans).
- Earlier automatic approval review rejected selecting a paid Render plan because no recurring spending limit had been approved. No paid resource was created or charged; that plan is now superseded by the Neon choice.
- The owner selected Resend. Its browser session currently requires sign-in; API key and verified sender are not configured.
- A continuously running publication worker and durable upload storage need eligible hosting resources. No paid worker, disk or upgrade was purchased.
- A GitHub push/redeploy does not create or connect these missing resources automatically.

## Verification

Final adapter regression results and failed attempts are recorded in STATUS.md. The native-entry probe simulates Vercel's overwritten IP header on local native Next; it is not a certification of the live Vercel edge or provider logs. It exercises the BFF, auth cookies/CSRF, encrypted single-use handoff, quotas, invalid capabilities and log/database redaction without sending real email.
