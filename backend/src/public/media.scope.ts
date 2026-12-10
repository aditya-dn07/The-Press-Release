import { Prisma } from "../generated/prisma/client.js";
import { visibleReleases } from "./query.js";
// One relation for all public image reads and public media DTOs. No working-copy media joins.
export function publicMediaScope(showDemo: boolean) {
  return Prisma.sql`SELECT a.id, a."publicId", a.variants, v.id AS "releaseId", v.slug,
    m.value AS metadata
    FROM (${visibleReleases(showDemo)}) v
    JOIN "ReleaseVersion" version ON version.id=v."publishedVersionId" AND version."releaseId"=v.id AND version."organisationId"=v."organisationId"
    JOIN "VersionMedia" vm ON vm."versionId"=version.id AND vm."releaseId"=v.id AND vm."organisationId"=v."organisationId"
    JOIN "MediaAsset" a ON a.id=vm."assetId" AND a."organisationId"=vm."organisationId"
    JOIN LATERAL jsonb_array_elements(COALESCE(version.snapshot->'media'->'images','[]'::jsonb)) m(value)
      ON m.value->>'assetId'=a.id::text AND m.value->>'publicId'=a."publicId"
    WHERE a.processed AND (${showDemo} OR NOT a."isDemo")`;
}
