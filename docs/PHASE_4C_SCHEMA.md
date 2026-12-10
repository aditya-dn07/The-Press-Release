# Phase 4C schema and ownership note

Package 1 extends the existing MediaAsset and ReleaseMedia tables. MediaAsset keeps immutable processed variants, a random 192-bit public identifier, validated MIME/dimensions/byte sizes, and the upload rights version and timestamp. ReleaseMedia holds working-copy alt text, caption, credit, ordering and hero selection. Release adds a video URL and social-image reference. No existing table or column is dropped or renamed.

VersionMedia is an immutable, tenant-constrained reference from a submitted ReleaseVersion to its assets. The version JSON contains the complete media metadata. These references prevent client deletion of submitted bytes; the existing version immutability trigger remains intact. Working-copy mutations increment the existing release revision under the existing organisation lock. Only Draft and Changes Requested are editable. No publication transition is introduced.

Every private operation derives the organisation from the current session membership and rechecks it inside the transaction. Unknown and other-organisation asset/release IDs return 404. Storage keys are never response fields. Raw input exists only in a bounded streaming buffer and is never written to storage; only decoded, metadata-stripped variants are persisted.

Owner-approved duplicate behavior: a duplicate starts with no images and retains the video URL. No asset or version references are copied.

Public delivery, a pointer to the currently published version, logos and share links belong to later packages. Package 1 exposes no public media or unauthenticated preview route.
