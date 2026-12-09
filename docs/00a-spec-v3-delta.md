# V3 change record · 7 December 2026

The Website Flow supplies the public reading, save-resume and approval-to-publication journeys. The V3 PDF is authoritative for architecture; V2 is the comparison copy. Compared the body text of the 21-page V2 and 25-page V3 PDFs. The substantive replacement is §11 and the four inserted subsections on V3 pp. 16–20. The new cover reflects that change. Later sections shift four pages; historical audit and product wording survive the shift.

| Section | V3 delta and continuing requirement | Documents affected |
|---|---|---|
| 1 · Summary | Same prototype snapshot and three authenticated panels. The old audit limits are historical; the selected architecture is a target. | 00, 18 |
| 2 · Benchmark | Same functional comparison and independent reader enhancement. | 03, 11 |
| 3 · Public | Same four discovery sections, canonical published articles and public reading. Server rendering consumes the API. | 01, 06, 17 |
| 3A · Reader | Same identity, dashboard, follows and preferences. Phase 1 owner scope defers personalised feeds. | 02, 03, 07–09 |
| 3B · Save | Same resume-after-login, session-owned unique bookmark and idempotent unsave. §11B now places the write in NestJS. | 07, 08, 12, 13, 17 |
| 3C · Privacy | Same minimal data, optional profile, export/delete and private-by-default reading activity. Processor map expands. | 13, 14 |
| 4 · Client | Same organisation onboarding and seven-step submission flow; independent client role grants on the same person. | 02, 03, 08, 09, 13 |
| 5 · Editorial | Same versioned queue, reasons, publishing permissions and audit history. API owns transitions. | 12, 13, 17 |
| 6 · Distribution | Same staged model. Commit only to owned-site publication at Stage 1. | 02, 11, 17 |
| 7 · Commercial/reporting | Same proposed later functions. Phase 6 owned-site receipt remains the confirmation until Phase 8. | 02, 05, 12 |
| 8 · RBAC | Same named roles; §11B gives the API session authority and mentions a possible Super Admin role. New role grants need approval. | 02, 13, ADR-002 |
| 9 · Lifecycle | Same private draft through approval, scheduling and publication. Rejection closes the submission permanently under owner direction. | 08, 12, 13 |
| 10 · Data | Same entities, constraints and audit requirements. DB mapping and reviewed migration ownership now belong to Prisma in backend. | 12, ADR-001 |
| 11 · Architecture | Replaces provider-open shared services with one repository, independently deployed frontend/API and future backend worker. | 01, 02, 04–06, 12–18, ADRs |
| 11A · New | Two roots, independent manifests/lockfiles and named frontend/backend modules. | 05, 16, 17 |
| 11B · New | Session cookies, backend authorisation, staff MFA, verification, origin/CSRF controls. | 13, 14, 17, ADR-002/006 |
| 11C · New | Vercel and Render settings, service split, app-local environments, single migration executor. | 14–16, ADR-001/004/007 |
| 11D · New | Branch promotion, independent deployments, conditional build skips, CI and staging. | 02, 05, 15, 16, ADR-007 |
| 12 · Roadmap | Same table and reader addendum. §11D adds explicit operational exit checks. | 05, 15, 16 |
| 13 · Acceptance | Same workflow, access, isolation, quality and privacy gates. Add cross-origin browser and cross-deployment compatibility tests. | 03, 05, 13, 15, 17 |
| 14 · Decisions | Same business questions and risks; stack selected in §11 still needs funding, domains, regions and auth decisions. | 02, 04, 14 |
| 15 · Existing routes | Same 14-page historical map and new reader paths; backend HTTP resources are independent of browser routes. | 00, 01, 06 |
| 16 · Sources | Benchmark sources and V2 reader scope note retained. Closing decision-table reference remains incorrect. | 00, 02, 18 |

## Conflicts to carry into approval

1. **Phase 2 exit.** §12 lists database, auth, environments, integrations and health. §11D also requires CI and first staging deployments. Proposed PR 2.4 includes those gates; missing plans or authorisation leave staging pending.
2. **Layout B versus the tree.** §11A and the owner's tree describe the destination. Rehearse relocation on an isolated branch/staging project, verify it, then request permission for production cutover. [Migration plan](16-monorepo-migration-plan.md)
3. **Queue timing.** §11/11C/11D describe queue and worker services, including staging. §11D assigns worker execution, retries and scheduling to Phase 6. Design the contracts now, defer provisioning/execution until approved. Owner to resolve any earlier staging requirement.
4. **Decision cross-reference.** §16 says §15; decisions are in §14. §15 remains the route baseline.
5. **Build skips.** §11D lists expected skips. Two independent lockfiles do not prove workspace detection or host configuration. Test frontend-only, backend-only, docs-only, mixed and deployment-config changes in staging.
6. **Region and domains.** Earlier Sydney default and example NZ hostnames cannot establish a supported Render location, owner domain control or compliance. Resolve before provisioning or authentication rollout.
7. **Activation and roles.** §11B summarises verified membership. The provisional owner decision permits scoped drafting/private preview during pending verification and gates submit. Treat the possible Super Admin title as ungranted until separately approved.


## V3_1 check · 9 December 2026

Only the V3 PDF is available locally: `C:\Users\Aditya\Downloads\The_Press_Release_EIN_Functional_Development_Specification_V3.pdf` (25 pages). No PDF was found in the workspace, no V3_1 copy in Downloads/Desktop, and this chat's local attachment inventory was empty. No cloud source was accessed. A section/page diff is **blocked**, not a finding of equality. The owner's statement that V3_1 prints Version 3.0 is supplied information, not independently verified.

Extracted locally with pypdf and cross-checked with PyMuPDF. The cover (p. 1) prints **Version 3.0**; all footers on pp. 2–25 print **Version 3.0 | 7 December 2026**. pypdf warned about malformed font mappings; PyMuPDF confirmed version labels and relevant role text. No PDF was modified.

Conflict 7 and the §8 row already partly recorded the naming issue. Explicit open conflict: **§11B p. 18 names Super Admin and Admin; §8 p. 12 and §14 p. 23 name Administrator.** Their relationship and staff role/exception grant and revocation authority are owner decision 1. No Super Admin, Finance or Support role is inferred. Scope differences in the unavailable V3_1 copy remain unassessed.

## V3_1 check — closeout 2026-12-09 UTC

**not run: files not available**. Decision C supplies `<PATH-TO-V3-PDF>` and `<PATH-TO-V3_1-PDF>`, not two existing paths. The required two-file precondition is absent. No new extraction, page diff, printed-label comparison or equality claim was made. The earlier single-V3 observations above remain historical evidence only. This does not block independent backend work.
