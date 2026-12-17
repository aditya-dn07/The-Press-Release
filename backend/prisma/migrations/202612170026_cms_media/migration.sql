-- Dedicated CMS namespace. Only re-encoded WebP bytes are retained.
CREATE TABLE "CmsAsset" (
  "id" UUID PRIMARY KEY,
  "publicId" TEXT NOT NULL UNIQUE,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "altText" TEXT NOT NULL CHECK (length(trim("altText")) BETWEEN 1 AND 250),
  "caption" TEXT NOT NULL,
  "credit" TEXT NOT NULL,
  "width" INTEGER NOT NULL, "height" INTEGER NOT NULL,
  "thumbWidth" INTEGER NOT NULL, "thumbHeight" INTEGER NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "hero" BYTEA NOT NULL, "thumb" BYTEA NOT NULL,
  "rightsVersion" TEXT NOT NULL,
  "rightsDeclaration" TEXT NOT NULL CHECK (length("rightsDeclaration") > 0),
  "rightsAcceptedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "uploadedBy" UUID NOT NULL REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK ("sizeBytes" = octet_length("hero") + octet_length("thumb") AND "sizeBytes" > 0)
);

CREATE TABLE "CmsPlacement" (
  "key" TEXT NOT NULL,
  "revision" INTEGER NOT NULL,
  "assetId" UUID NOT NULL REFERENCES "CmsAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "altText" TEXT NOT NULL, "caption" TEXT NOT NULL, "credit" TEXT NOT NULL,
  PRIMARY KEY ("key","revision","assetId"),
  FOREIGN KEY ("key","revision") REFERENCES "EditorialDocumentRevision"("key","revision") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "CmsPlacement_assetId_idx" ON "CmsPlacement"("assetId");
