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

## Current owner instruction: timeout repair without DNS or Resend

The owner explicitly stopped DNS linking and Resend setup and requested fixing the live timeout. No further DNS/provider/key work or paid-resource provisioning is part of this repair.

The API previously exited at startup because REDIS_URL was absent; Resend credentials would have been the next startup blocker. The timeout fix adds explicit optional-service settings: REDIS_ENABLED=false and MAIL_TRANSPORT=disabled. Redis remains mandatory by default. In this explicit mode readiness checks the real PostgreSQL database, and the core API can serve public pages and existing-account sessions. A publication worker refuses to start without Redis; future scheduling returns 503, and hosted private preview handoffs remain unavailable instead of silently connecting to localhost. Publish-now remains database-backed.

Disabled mail does not log, write outbox files, send, or acknowledge delivery. Register/resend/reset requests return the same 503 before any account lookup or mutation; verification and authentication requirements remain intact. Contact/invitation sending fails without false delivery success. Production still rejects test/outbox senders and insecure cookies. Email-dependent flows are unavailable until a sender is intentionally enabled.

The historical DNS/Resend/budget notes below describe the earlier deployment attempt; the owner has deferred those workflows.

## Verified timeout-repair rollout

Backend code f7b5134f7c0354fa118783ad43d69be4c4bb8cfa was pushed normally to main before the existing Render environment was updated. REDIS_ENABLED=false was saved. The first existing MAIL_TRANSPORT edit did not persist; the next deployment correctly passed the Redis gate but still stopped at Resend validation. The mail-mode row was safely replaced with a newly entered disabled value without revealing existing secrets.

Render deployment dep-dcehltvf3r2c73cp5640 subsequently succeeded and became Live in 1 minute 23 seconds. Its logs confirm normal application startup and no pending migrations. Real https://the-press-release.onrender.com/health/ready returned 200 with status ok. The live Vercel homepage, release archive, industry/location indexes, featured page, registered static/auth pages, RSS, sitemap and robots now respond successfully. The homepage response was about 3.2 seconds during the first repair verification; the API BFF readiness response was 200. Protected sessions remain 401, and both disabled verification-resend and password-reset requests return 503/service_unavailable. No user or email was created by these checks.

Probes of unregistered /about, /newsrooms and /organisations returned 404; these are not page routes in this application. Legacy /article returns a redirect. No fake article or taxonomy seed was added to the real database; the live homepage correctly shows its empty release state.

Free Render can resume slowly after idle. The follow-up frontend change uses a 55-second hosted backend-request budget inside explicit 60-second Next function limits; local timeouts retain their earlier values, and private preview deadlines remain unchanged. This covers public SSR, normal API proxy requests, contact actions, public media and guidelines. Requests remain bounded and visibility is rechecked instead of caching stale public data. Next's installed maxDuration guide and [Vercel function-duration reference](https://vercel.com/docs/functions/configuring-functions/duration) were consulted. npm.cmd run test:cold-start passed using real built Next and a loopback API delayed 9 seconds for SSR and 31 seconds for the BFF. Actual long-idle wake-up duration is provider-controlled; no paid upgrade or artificial keep-alive monitor was created.

## Signed-in database connection and migrations

After the owner signed in, Neon account aditya@digitalneighbour.nz was verified. The owner-created Free project my-neon-project (royal-sound-30337852), production branch br-proud-king-bixocyk4, is in AWS Singapore. Its PostgreSQL version is 18; the existing owner-created database was retained instead of creating a duplicate or changing its version. The public schema was empty before deployment.

The direct TLS connection was copied from the visible Neon connection dialog into Render's DATABASE_URL without printing its password or storing it in a repository/local environment file. Thirteen runtime settings were saved on the existing API: DATABASE_URL, NODE_ENV, PORT, FRONTEND_URL, COOKIE_SECURE, COOKIE_SAMESITE, MAIL_TRANSPORT, MAIL_FROM, CONTACT_RECIPIENT, SHOW_DEMO_CONTENT, AUTH_SECRET, MFA_ENCRYPTION_KEY and GATEWAY_SECRET. Independent secrets were generated using Render's Generate controls; MFA/gateway values were encoded as 32-byte base64url keys. Values remain in hosting secrets.

The single-instance start command is now npm run db:migrate:deploy && npm run start:prod. Render deployment dep-dceh3bl9fdbs73f3opeg built commit 0ca1681 and successfully applied all 20 migrations at 14:51 IST on 12 December. The following application startup failed with Invalid REDIS_URL because no dedicated queue connection exists yet. This verifies database connectivity/schema deployment, not application readiness.

The second normal fast-forward push, 0ca1681d4888305d8f13c2f85a6ee4e1b2a2b99f, contains the hosted adapters. Vercel auto-deployment 132sma4oMPXj4qS3vdDAbgqxSAuw was Ready in 27 seconds. The existing project's Domains page confirms frontend-zeta-lemon-44.vercel.app is its Production domain. After the owner completed sign-in and clarified that Vercel uses Google, the existing frontend project was accessed successfully. Its Google account retains primary .co.nz; no account email/ownership was changed. The owner-specified .nz address remains the Neon/Render/Resend account and contact recipient. Production GATEWAY_SECRET was copied privately from the existing Render secret and saved as a Vercel Secret; PUBLIC_API_BASE_URL and SITE_URL were saved for Production with the existing backend/canonical site origins. The public-prefixed API origin uses Config visibility as required by Vercel. All three saved names were confirmed after refreshing. An attempted UI redeploy did not yield a visible new deployment, so the next GitHub push is used to trigger a fresh build with the saved settings.

Resend account aditya@digitalneighbour.nz is signed in. Sender subdomain updates.digitalneighbour.nz was added (domain f10f31bd-1dd4-488d-87d9-4c2acdc2a656, Tokyo region); sending is enabled and receiving disabled. Status is pending: DNS records have not been added; [the prepared DNS checklist](DEPLOYMENT-DNS.md) records the three public values. MAIL_FROM is prepared as no-reply@updates.digitalneighbour.nz. A Sending access key form is prepared, but no API key has been created. The domain selector currently offers only All domains while verification is pending, so a domain-restricted credential is not yet available.

## Runtime configuration

Keep all credentials in hosting secrets. Never commit actual environment values or expose secrets through NEXT_PUBLIC_ variables. Do not pull production credentials over the local development environment.

| Backend / worker variable | Required configuration |
|---|---|
| NODE_ENV | production |
| PORT | Render web-service port; explicitly set a valid port for the worker's shared configuration |
| FRONTEND_URL | The one canonical frontend HTTPS origin |
| DATABASE_URL | Dedicated Neon PostgreSQL connection with TLS; use the direct endpoint for this long-running API/worker and migrations |
| REDIS_ENABLED | false for the owner-requested optional-service deployment; defaults to true |\n| REDIS_URL | Required only when Redis is enabled; dedicated private DNS or authenticated TLS |
| AUTH_SECRET | Independently generated session/auth secret |
| MFA_ENCRYPTION_KEY | Independent 32-byte base64url key |
| GATEWAY_SECRET | Another independent 32-byte base64url key, identical only between this API and its Vercel frontend |
| COOKIE_SECURE | true |
| COOKIE_SAMESITE | Lax |
| MAIL_TRANSPORT | disabled for this deployment; resend only when a live sender is intentionally configured |
| RESEND_API_KEY | Required only when MAIL_TRANSPORT=resend |
| MAIL_FROM | Required only when MAIL_TRANSPORT=resend |
| CONTACT_RECIPIENT | aditya@digitalneighbour.nz |
| SHOW_DEMO_CONTENT | false |
| MEDIA_STORAGE_DIRECTORY | Optional absolute path for legacy files and local demo seeds only |

Frontend: PUBLIC_API_BASE_URL is https://the-press-release.onrender.com, SITE_URL is the canonical frontend HTTPS origin, and GATEWAY_SECRET matches the backend. No database credential belongs in the frontend.

Render roots and commands:

| Process | Root | Build | Start |
|---|---|---|---|
| Existing API | backend | npm ci --include=dev && npm run build | npm run db:migrate:deploy && npm run start:prod |
| Separate publication worker | backend | npm ci --include=dev && npm run build | npm run start:worker |

Run npm run db:migrate:deploy exactly once in a controlled release step after verifying the new dedicated database target. A paid API's pre-deploy step can perform it. On a single free test instance, prepend the migration command to API startup only after DATABASE_URL is confirmed; never migrate an unrelated existing database. The worker does not run migrations. Normal demo/operator seeds deliberately refuse production. Real taxonomy and first-Administrator setup remain controlled operator work.

## Hosted adapters

Production Redis supports private DNS and rediss credentials/TLS. Development/test retain their existing loopback-only Redis restrictions. Readiness and the worker use ioredis with bounded health probes and the full connection URL; TLS validation is not disabled.

The Resend adapter uses its fixed HTTPS email API with a verified MAIL_FROM. All call sites await asynchronous delivery; notification state becomes sent only after provider acceptance, and failures retain the existing bounded retry state. Generic authentication challenge acknowledgements remain generic during a provider outage. No provider error body, authentication URL, key or message is logged. See [Resend send API](https://resend.com/docs/api-reference/emails/send-email).

On Vercel, the application uses native Next Proxy instead of the local custom Node entry. The gateway reads the platform-owned client address and signs the client/method/path/timestamp before forwarding. The API verifies that signature; caller forwarding headers are not accepted as production client identity. Request headers are described in [Vercel's official reference](https://vercel.com/docs/headers/request-headers).

A rewritten native preview can re-enter Proxy; only the authenticated render ticket matching both the rewritten route and platform client may continue to the normal renderer. Invalid caller headers cannot bypass capability validation. Private preview validation still performs one capability lookup against the existing quota. A successful gateway lookup creates a 30-second, single-use Redis render ticket, encrypted with AES-GCM under a purpose-derived gateway key and bound to the client. Next receives an opaque route/ticket, reads the private handoff using an authenticated backend request, and uses the original ArticleContent component. No body-sized request header or shared serverless global is required. Redis keys contain hashed tickets; values do not contain plaintext private preview data. The original local custom-entry path remains available and independently tested.

Serverless request-log infrastructure is outside the application's log filter. Hosted access-log handling, distributed limiter guarantees, backups, first-admin recovery and other operational release gates still require real environment validation.

## Database choice and access still required

- Neon Free PostgreSQL is connected and all migrations are applied, as recorded above. No Render PostgreSQL database was created.
- Neon Free has usage limits and scales to zero when idle; validate first-request connection latency against the existing bounded database readiness/request timeouts. This is not a promise of unlimited always-on capacity. See [Neon Free storage announcement](https://neon.com/blog/neon-free-plan-1-gb-per-project) and [Neon plans](https://neon.com/docs/introduction/plans).
- Earlier automatic approval review rejected selecting a paid Render plan because no recurring spending limit had been approved. No paid resource was created or charged; that plan is now superseded by the Neon choice.
- Resend DNS verification and a restricted sending key remain pending. The authoritative nameservers are branded ns1.digitalneighbour.nz and ns2.digitalneighbour.nz; that does not identify the DNS control panel. The owner was asked which provider manages these records.
- The Render workspace already has a different Free Key Value instance, cache (red-dc2tf840916s73b3qk7g), verified as $0/25 MB/no persistence. It was not changed or reused. A dedicated press-release-queue creation form was prepared for Free/noeviction/Singapore/My project, but provisioning did not complete. Render allows only one active Free Key Value instance per workspace ([free limits](https://render.com/docs/free)); no paid queue was created.
- No paid resource or upgrade was purchased. The worker and dedicated queue remain separate hosting decisions.

## Release image storage

Migration `202612180027_durable_media` adds the `MediaObject` table. New publisher images and logos store their processed WebP variants in PostgreSQL alongside the asset in one transaction. CMS images already use PostgreSQL. Database backups must include the byte columns. Monitor database usage as uploads accumulate. The API never needs to retain the raw file.

Existing files on disk remain readable while present. The migration cannot reconstruct lost bytes. For a missing release image, an organisation owner can open the release details and choose the original upload. The recovery action compares the dimensions, MIME type, length and SHA-256 hash of each processed variant with its saved metadata. It inserts missing objects only, keeping published versions, URLs, alt text and approvals intact.

The Next.js functions use Singapore (`sin1`) alongside the API. After a release, check the live Vercel region, API readiness, and all three public image variants. Use a signed-in staff session to verify the dashboard, review queue, page editor and settings. A free API instance can still take time to wake after inactivity.
- A GitHub push/redeploy does not create or connect these missing resources automatically.

## Verification

Final adapter regression results and failed attempts are recorded in STATUS.md. The native-entry probe simulates Vercel's overwritten IP header on local native Next; it is not a certification of the live Vercel edge or provider logs. It exercises the BFF, auth cookies/CSRF, encrypted single-use handoff, quotas, invalid capabilities and log/database redaction without sending real email.
