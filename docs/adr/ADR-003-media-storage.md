# ADR-003 · Media storage

**Status** · Proposed – no implementation in this PR

## Context

Uploads and private previews precede editorial approval. A withdrawn article may require immediate asset revocation.

## Options

Amazon S3 or Cloudflare R2 with private object keys and scoped signed access.

## Decision

Defer vendor selection. Keep asset metadata and revision links in the application database. Authorise upload and preview on the server. Approve public delivery only for a published revision.

## Consequences

Evaluate direct upload size/type validation, scanning, expiry, rights declarations and purge behaviour on a disposable object.

## Risks

Signed URLs can be shared until expiry. Cache invalidation, storage region, backup and account deletion require joint review.

## Official documentation

Checked 7 December 2026. [S3 presigned access](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) · [R2 presigned access](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
