# Environments and operations

Accountable owner for each environment, backups, incidents, integration failures, access reviews and privacy escalation: **Product Owner until reassigned**. No cloud account or hosting vendor is assumed.

| Environment | Data and access | Migration and readiness |
|---|---|---|
| Local | Loopback PostgreSQL, isolated volume, synthetic fixtures and local-only credentials. | Developer reviews SQL, migrates empty DB twice and seeds twice. Integration tests create a uniquely named disposable database on the local test server. |
| Preview | Isolated short-lived database/credentials per branch, synthetic data. No production copy. | Apply reviewed migrations to a fresh database before deploying a preview. Delete preview data/credentials at retirement. |
| Staging | Separate database, private secrets, representative synthetic fixtures and restricted operators. | Rehearse migration, backup/restore, application compatibility, smoke and failure paths before promotion. |
| Production | Dedicated restricted network and least-privilege application credentials. Proposed managed Sydney deployment awaits adviser and owner. | Named migration identity and approval; backups verified, one migrator per deployment. Record revision, migration journal and result. |

## Local PR 2.1 runbook

Use Node 24 and npm.cmd on Windows. Copy `.env.example` to ignored `.env` and replace placeholders with local-only values. Use the same local password in Compose and the two database URLs (URL-encode it as appropriate). Compose binds 127.0.0.1:55432. `docker compose up -d --wait` starts the local database. Check with `npm.cmd run db:migrate`, `npm.cmd run db:seed`, repeat both, then run `npm.cmd test`. TEST_DATABASE_URL must point to a loopback PostgreSQL maintenance database with CREATEDB privilege. Tests create and remove only their own random database. Use `docker compose stop` to stop this project's database and retain the volume.

## Secrets, release and recovery

- Commit only the template. Keep database URLs, passwords, signing material and later provider credentials in environment-scoped secret storage. No secret may use NEXT_PUBLIC_. Rotate on disclosure. Never log secret values or include diagnostics in the public health response.
- Change the typed schema, run `npm.cmd run db:generate`, inspect SQL, snapshot and migration journal in review. Check transaction safety, locks, indices, existing data and old/new app compatibility. Apply committed forward migrations once through the deployment migrator. Never rewrite applied SQL or use schema push against shared databases.
- Take and verify a pre-change backup for material changes. Restore to an isolated environment and check row counts, constraints, reader/tenant separation, deletion-marker replay and app health. Record restore success, owner, recovery window and data-loss tolerance once approved. A backup without a tested restore does not pass the gate.
- For a failed migration, stop rollout, inspect the journal, compare schema and repair with reviewed forward SQL. Roll back application code only when schema-compatible. Destructive recovery or production restore requires explicit approval.
- Proposed monitoring: health status/error rates, pool exhaustion, failed migrations, backup freshness and restore results. Add queue lag, retries and confirmation failures when those services exist. Alert thresholds, destination, primary/deputy and escalation policy are pending owner approval.
- Incident response placeholder: identify affected environment and time in UTC, restrict access if needed, preserve minimal evidence, notify the assigned owner, restore/verify service, record incident and follow-up. Adviser determines personal-data incident handling and notification requirements. NZ display default is Pacific/Auckland.
