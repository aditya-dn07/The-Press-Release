import { Prisma } from "../generated/prisma/client.js";
import { visibleReleases } from "./query.js";
// One relation for all public image reads and public media DTOs. No working-copy media joins.
export function publicMediaScope(showDemo: boolean) {
  return Prisma.sql`SELECT 'release' AS kind,a.id, a."publicId", a.variants, v.id AS "releaseId", v.slug,
    m.value AS metadata
    FROM (${visibleReleases(showDemo)}) v
    JOIN "ReleaseVersion" version ON version.id=v."publishedVersionId" AND version."releaseId"=v.id AND version."organisationId"=v."organisationId"
    JOIN "VersionMedia" vm ON vm."versionId"=version.id AND vm."releaseId"=v.id AND vm."organisationId"=v."organisationId"
    JOIN "MediaAsset" a ON a.id=vm."assetId" AND a."organisationId"=vm."organisationId"
    JOIN LATERAL jsonb_array_elements(COALESCE(version.snapshot->'media'->'images','[]'::jsonb)) m(value)
      ON m.value->>'assetId'=a.id::text AND m.value->>'publicId'=a."publicId"
    WHERE a.processed AND (${showDemo} OR NOT a."isDemo")
    UNION ALL SELECT 'logo' AS kind,a.id,a."publicId",a.variants,NULL::uuid AS "releaseId",o.slug,
    jsonb_build_object('altText',o.name||' logo','caption','','credit','','position',0,'hero',false) AS metadata
    FROM organisation o JOIN "MediaAsset" a ON a.id=o."logoAssetId" AND a."organisationId"=o.id
    WHERE o."verificationStatus"='verified' AND o."newsroomActive" AND NOT o."newsroomSuspended" AND o.slug IS NOT NULL AND a.processed
    AND (${showDemo} OR (NOT o."isDemo" AND NOT a."isDemo"))`;
}
