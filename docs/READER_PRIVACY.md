# Reader data inventory

This local Phase 3B implementation reuses PostgreSQL identity and opaque HttpOnly sessions.

| Data | Storage and purpose | Export and deletion |
|---|---|---|
| Display name and verified email | auth_user. Account identification and display. Email is read-only in this phase. | Own JSON export. Removed on Reader-only deletion, or replaced by an irreversible placeholder if a historical domain foreign key prevents row removal. |
| Password hash | credential. Argon2id authentication and confirmation of sensitive self-service actions. | Excluded from export. Removed on deletion. |
| Optional NZ region | ReaderProfile.location stores the region slug. | Included in own profile export. Removed on deletion. |
| Saved releases | Bookmark, unique per Reader and release. | Public items have public title/reference in export. Private items export unavailable and saved date only. Removed on deletion. |
| Follows | Follow, per Reader and eligible target. | Public target names/slugs exported. Unavailable targets use generic markers. Removed on deletion. |
| Topics, alert frequency and opt-in | ReaderPreference. Feed selection and stored settings. | Included in own export and removed on deletion. No newsletter delivery in this phase. |
| Consent history | ConsentEvent, wording version, source, grant/withdrawal and UTC time. Updates are blocked by PostgreSQL. | Own events exported. Events are removed with account deletion. |
| Sessions and challenges | AuthSession and AuthChallenge. Authentication, verification and reset. Only keyed digests are stored. | Tokens and session records excluded from export. All sessions and challenges revoked/deleted with account deletion. |
| Audit events | AuditEvent. Security accountability, using opaque actor/object IDs. | Export/deletion events contain no personal content. Existing immutable audit rows retain opaque IDs after deletion. |
| Local auth email | Gitignored operator outbox files contain recipient and single-use links. Access is through the local OS account/CLI. | Outside Reader JSON export. These operator files need an approved operational retention process before launch. |

The browser holds transient account and saved-status state. PostgreSQL remains authoritative. No Reader view tracking, history, analytics, or third-party scripts are added.

## Client membership and organisation data

Publisher activation retains the same Reader identity and personal records. Organisation profile, contacts, boilerplate, verification requests and newsroom settings live in PostgreSQL and use current membership for access. Only approved public newsroom fields are selected for public reads. Contact-library data stays private.

Notifications belong to individual Owner recipients and have read state plus pending/sent/failed email state. Local outbox messages contain escaped fixed templates and invitation links. No tracking pixels are added. Notification and verification-evidence retention require launch review.

A former Contributor can leave or be removed, then use Reader deletion. Historical invitation addresses are replaced during that deletion. Existing membership/audit references may require an anonymised identity row. Owners remain directed to support until ownership transfer and organisation closure are defined. The Reader JSON export continues to cover personal Reader data; organisation data access and closure policies need separate review.

## Human legal review

Review Terms and Privacy for actual profile fields, optional newsletter choice, consent wording, export confirmation, account deletion eligibility, security audit tombstones, operator outbox access, and pending retention policy. The existing distribution statements need review before launch. The legal page texts are preserved.

No automatic time-based purge is introduced. Decide retention for unverified and inactive accounts, audit events, consent history and local auth email. Define newsletter suppression storage when delivery is implemented.

Profile photo is deliberately deferred from specification section 3A until public media delivery exists in Phase 4/5. Display name is required. Phone, company and address are not Reader profile fields.
