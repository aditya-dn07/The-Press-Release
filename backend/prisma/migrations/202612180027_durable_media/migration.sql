CREATE TABLE "MediaObject" (
  "key" UUID PRIMARY KEY,
  "assetId" UUID NOT NULL REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "bytes" BYTEA NOT NULL CHECK (octet_length("bytes") BETWEEN 1 AND 5242880)
);
CREATE INDEX "MediaObject_assetId_idx" ON "MediaObject" ("assetId");
