# Proposed user journeys

The diagrams describe future behaviour. UTC is the storage time standard. Show Pacific/Auckland by default, with local offset for scheduling.

## 1. Guest discovers a release

**Screens.** Home, archive, search results, article, newsroom.

```mermaid
flowchart LR
 H[Home] --> A[All or Featured]
 H --> S[Search]
 S --> F[Combine filters]
 A --> D[Published article]
 F --> D
 D --> N[Company newsroom]
```

1. Enter a keyword or choose a section. Apply a region/industry/date and open a matching card. Read and share the canonical article without an account.

**Failure states.** Empty results offer Clear filters. Invalid filters stay visible with a correction. An unavailable slug returns to results. Loading failure offers retry.

## 2. Guest saves after sign-in or registration

**Screens.** Listing or article, login/register, email verification, same article, Saved articles.

```mermaid
flowchart TD
 G[Save on card or article] --> I[Remember article and save intent]
 I --> L{Account?}
 L -->|Existing| S[Sign in]
 L -->|New| R[Register and verify email]
 S --> A[Return to same article]
 R --> A
 A --> V{Still published?}
 V -->|Yes| B[Session-owned unique bookmark]
 B --> C[Confirmed saved]
 V -->|No| U[Unavailable]
```

1. Capture the intent, authenticate, and resolve the original published ID. Show Saved only after persistence. Open Saved articles on another device, then unsave twice and verify zero rows.

**Failure states.** Cancellation preserves guest reading. Expired verification offers resend. Failed write shows Retry and previous state. Anonymous or cross-reader writes are denied.

## 3. Reader follows and sets preferences

**Screens.** Company newsroom, industry and location listings, Following, Preferences.

```mermaid
flowchart LR
 N[Newsroom] --> F[Follow company]
 I[Industry page] --> K[Follow industry]
 L[Region or city page] --> J[Follow place]
 F --> M[Following]
 K --> M
 J --> M
 M --> P[Preferences]
 P --> C[Confirm saved choices]
```

1. Follow one of each target type, verify all three in Following, then unfollow one. Set topics and alert frequency. Newsletter consent starts off and can be withdrawn independently.

**Failure states.** Duplicate follows resolve to one relationship. Removed target displays unavailable. Failed write retains confirmed choices. Expired session asks for sign-in.

## 4. Reader activates publisher access

**Screens.** Reader dashboard, publisher activation, pending state, Client dashboard, Saved articles.

```mermaid
flowchart TD
 R[Reader dashboard] --> A[Become a Publisher]
 A --> O[Create or join organisation]
 O --> P[Verification pending]
 P -->|Authorised decision| C[Client panel]
 P -->|Return| S[Existing saved articles]
 C --> S
```

1. Reuse the current User ID. Submit the organisation request and show its status. After the approved check, grant membership and switch panels. Verify saved articles remain attached to the same account.

**Failure states.** Duplicate request reopens pending status. A denied request shows an approved contact route. Loss of client eligibility preserves Reader access subject to account status. Evidence requirements remain open.

## 5. Client revises and publishes

**Screens.** Client dashboard, editor steps 1–7, private preview, release timeline, staff queue/workspace, Publications, article and receipt.

```mermaid
flowchart TD
 D[Draft and seven steps] --> P[Private preview]
 P --> S[Submitted snapshot]
 S --> I[In Review]
 I --> C[Changes Requested]
 C --> R[Resubmitted: next revision]
 R --> I
 I --> A[Approved revision]
 A -->|Publish now| L[Published on owned site]
 A --> T[Scheduled]
 T -->|Due and still approved| L
 L --> E[Client receipt]
```

1. Save, preview and submit one locked revision. Staff request specific changes. Revise the same release and resubmit. Staff approve that version, then the authorised publisher publishes now or schedules it. The client receives its live URL, publication time, status, categories and newsroom link.

**Failure states.** Invalid media or missing declaration blocks submit. Failed save keeps edits. Stale revision requires reconciliation. Past/ambiguous times prompt correction. A cancelled or superseded job cannot publish. Retry a failed job once logically.

## 6. Client receives a rejection

**Screens.** Release timeline and feedback, client dashboard, new draft editor.

```mermaid
flowchart LR
 I[In Review] --> R[Rejected with reason]
 R --> H[Closed history]
 H --> N[Start fresh draft]
 N --> S[New submission ID]
```

1. Read the recorded reason. The rejected release remains closed permanently. Start a fresh draft only as a new submission. Its approval history starts empty.

**Failure states.** Attempted resubmission on the closed ID is denied. Failed new-draft creation leaves the original record untouched.

## 7. Editor reviews a submission

**Screens.** Staff challenge, queue, review workspace/compare, decision confirmation, audit event.

```mermaid
flowchart LR
 M[Staff MFA] --> Q[Scoped queue]
 Q --> W[Assigned workspace]
 W --> V[Compare versions and verify checks]
 V --> A{Decision}
 A -->|Changes| C[Comments required]
 A -->|Reject| R[Reason required]
 A -->|Approve| P[Record exact revision]
 A -->|Escalate| E[Reassign]
```

1. Open a permitted queue item, inspect the locked version and previous feedback, then record a reasoned decision. Notify the client. Approval leaves the release private until successful publication.

**Failure states.** Missing MFA/assignment blocks access. Missing required reason prevents decision. A conflicting decision asks the reviewer to refresh and review the latest revision.

## 8. Administrator manages publication and reader accounts

**Screens.** Staff home, Publications, withdrawal confirmation, Reader management, account-action confirmation, Audit.

```mermaid
flowchart TD
 A[Administrator with MFA] --> P[Publications]
 P --> F[Feature or unfeature published release]
 P --> W[Confirm withdrawal and reason]
 W --> U[Remove public content and refresh views]
 A --> R[Reader aggregates]
 R --> T[Find specific account for action]
 T --> S[Confirm suspend or restore]
 F --> E[Audit event]
 U --> E
 S --> E
```

1. Feature a published item and check Featured. Unfeature retains its archive entry. Withdrawal removes the release from public surfaces. For a targeted reader, confirm suspend or restore, record reason and actor, then check the new account state.

**Failure states.** Refuse featuring a private release, stale changes and unauthorised actions. A failed withdrawal invalidation needs operational recovery. Reject duplicate/state-incompatible account actions. Default staff views expose no private saves or history.
