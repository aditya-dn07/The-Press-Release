BEGIN;
ALTER TABLE organisation ADD COLUMN "logoAssetId" uuid;
ALTER TABLE organisation ADD CONSTRAINT organisation_logo_owner_fkey FOREIGN KEY (id,"logoAssetId") REFERENCES "MediaAsset"("organisationId",id) ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
