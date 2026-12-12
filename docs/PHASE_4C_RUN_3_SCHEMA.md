# Share-link schema note (before migration)

One additive ReleaseShareLink entity: UUID ID; releaseId/organisationId composite ownership FK with cascading draft deletion; unique SHA-256 tokenHash; creator and optional revoker references; UTC created/expires/revoked/lastAccessed timestamps and release/expiry indexes. No raw token or label. AuthUser/Organisation/Release gain reverse relations only. Existing opaque MediaAsset.publicId is sufficient; no media schema change.

Creation serialises on the existing organisation lock. Public access checks database clock, revocation, eligible current release status and non-suspended organisation on every load/byte request; current ReleaseMedia only. Creator removal/leave revokes active links inside the same transaction. Expired/revoked/ineligible links are retained; no purge job or TTL override.
