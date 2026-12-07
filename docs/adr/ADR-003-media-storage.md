# ADR-003 · Private media and S3-compatible storage

**Status** · Proposed – no implementation

## Context

Editorial assets can contain personal information before review. **Superseded by V3:** selection of storage around frontend-hosted upload operations.

## Options

Compare an S3 bucket and a compatible object store. Evaluate region, signing, private access, object deletion, egress and purge behaviour on the intended plan. A private signed upload reduces API bandwidth; an API-mediated upload simplifies inspection but adds load.

## Decision

Use private S3-compatible storage. NestJS verifies membership, ownership, quotas and rights declaration before issuing a short-lived operation-specific URL for a fresh key. Validate the stored object before making it usable; persist metadata, status and version linkage in PostgreSQL. Only approved published variants may become public.

## Consequences

Keep signing credentials in backend services and private previews scoped to the authorised revision. On withdrawal, revoke public variants and invalidate caches after accounting for other authorised references.

## Risks and verification

Choose the store after reviewing processing locations and testing expiry, upload limits, content mismatch, replacement, draft isolation and withdrawal. Signing and expiry alone cannot validate the uploaded contents.

## Official documentation

Checked 7 December 2026. [Amazon S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)
