BEGIN;

-- CreateEnum
CREATE TYPE "ReleaseStatus" AS ENUM ('Draft', 'Submitted', 'In Review', 'Changes Requested', 'Resubmitted', 'Approved', 'Scheduled', 'Published', 'Rejected', 'Withdrawn/Unpublished');

-- CreateEnum
CREATE TYPE "FollowTarget" AS ENUM ('company', 'industry', 'location');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrganisationVerification" ADD VALUE 'unverified';
ALTER TYPE "OrganisationVerification" ADD VALUE 'suspended';

-- AlterTable
ALTER TABLE "audit_event" ADD COLUMN     "newValues" JSONB,
ADD COLUMN     "oldValues" JSONB,
ADD COLUMN     "operator" TEXT;

-- AlterTable
ALTER TABLE "organisation" ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rejectionReason" TEXT;

-- CreateTable
CREATE TABLE "Release" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT,
    "body" TEXT,
    "language" TEXT,
    "byline" TEXT,
    "contact" JSONB,
    "status" "ReleaseStatus" NOT NULL DEFAULT 'Draft',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMPTZ(6),
    "publicationUrl" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "organisationId" UUID NOT NULL,

    CONSTRAINT "Release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleaseVersion" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "submittedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "submittedById" UUID NOT NULL,

    CONSTRAINT "ReleaseVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Topic" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Topic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "City" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "regionId" UUID NOT NULL,

    CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "caption" TEXT,
    "altText" TEXT NOT NULL,
    "rightsDeclaration" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "uploaderId" UUID NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleaseMedia" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "assetId" UUID NOT NULL,

    CONSTRAINT "ReleaseMedia_pkey" PRIMARY KEY ("releaseId","assetId")
);

-- CreateTable
CREATE TABLE "ReviewRecord" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "decision" TEXT NOT NULL,
    "comment" TEXT,
    "checklist" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "reviewerId" UUID NOT NULL,

    CONSTRAINT "ReviewRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishJob" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idempotencyKey" TEXT NOT NULL,
    "scheduledAt" TIMESTAMPTZ(6) NOT NULL,
    "timezone" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockToken" UUID,
    "lockedUntil" TIMESTAMPTZ(6),
    "error" TEXT,
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "versionId" UUID NOT NULL,

    CONSTRAINT "PublishJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sentAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID,
    "recipientId" UUID NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReaderProfile" (
    "userId" UUID NOT NULL,
    "avatarKey" TEXT,
    "location" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Pacific/Auckland',

    CONSTRAINT "ReaderProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ReaderPreference" (
    "userId" UUID NOT NULL,
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "alertFrequency" TEXT,
    "newsletterOptIn" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ReaderPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Bookmark" (
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,

    CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("userId","releaseId")
);

-- CreateTable
CREATE TABLE "Follow" (
    "targetType" "FollowTarget" NOT NULL,
    "targetId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" UUID NOT NULL,

    CONSTRAINT "Follow_pkey" PRIMARY KEY ("userId","targetType","targetId")
);

-- CreateTable
CREATE TABLE "ConsentEvent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "purpose" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "noticeVersion" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" UUID NOT NULL,

    CONSTRAINT "ConsentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Package" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "configuration" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Package_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entitlement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "validFrom" TIMESTAMPTZ(6),
    "validUntil" TIMESTAMPTZ(6),
    "organisationId" UUID NOT NULL,
    "packageId" UUID NOT NULL,

    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "providerReference" TEXT,
    "state" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "invoiceId" UUID NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditLedgerEntry" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "movement" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "paymentId" UUID,

    CONSTRAINT "CreditLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Destination" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "region" TEXT,
    "industry" TEXT,
    "agreementStatus" TEXT NOT NULL,

    CONSTRAINT "Destination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DistributionTarget" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "selectedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "destinationId" UUID NOT NULL,
    "entitlementId" UUID,

    CONSTRAINT "DistributionTarget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryRecord" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "attemptedAt" TIMESTAMPTZ(6) NOT NULL,
    "state" TEXT NOT NULL,
    "reference" TEXT,
    "attempt" INTEGER NOT NULL,
    "error" TEXT,
    "organisationId" UUID NOT NULL,
    "targetId" UUID NOT NULL,

    CONSTRAINT "DeliveryRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlacementRecord" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "url" TEXT NOT NULL,
    "publishedAt" TIMESTAMPTZ(6),
    "method" TEXT NOT NULL,
    "checkedAt" TIMESTAMPTZ(6) NOT NULL,
    "status" TEXT NOT NULL,
    "organisationId" UUID NOT NULL,
    "deliveryId" UUID NOT NULL,

    CONSTRAINT "PlacementRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffInvitation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "consumedAt" TIMESTAMPTZ(6),
    "revokedAt" TIMESTAMPTZ(6),
    "invitedById" UUID NOT NULL,

    CONSTRAINT "StaffInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleaseIndustry" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "industryId" UUID NOT NULL,

    CONSTRAINT "ReleaseIndustry_pkey" PRIMARY KEY ("releaseId","industryId")
);

-- CreateTable
CREATE TABLE "ReleaseRegion" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "regionId" UUID NOT NULL,

    CONSTRAINT "ReleaseRegion_pkey" PRIMARY KEY ("releaseId","regionId")
);

-- CreateTable
CREATE TABLE "ReleaseCity" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "cityId" UUID NOT NULL,

    CONSTRAINT "ReleaseCity_pkey" PRIMARY KEY ("releaseId","cityId")
);

-- CreateTable
CREATE TABLE "ReleaseTopic" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "topicId" UUID NOT NULL,

    CONSTRAINT "ReleaseTopic_pkey" PRIMARY KEY ("releaseId","topicId")
);

-- CreateTable
CREATE TABLE "ReleaseTag" (
    "organisationId" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "tagId" UUID NOT NULL,

    CONSTRAINT "ReleaseTag_pkey" PRIMARY KEY ("releaseId","tagId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Release_slug_key" ON "Release"("slug");

-- CreateIndex
CREATE INDEX "Release_status_publishedAt_id_idx" ON "Release"("status", "publishedAt", "id");

-- CreateIndex
CREATE INDEX "Release_organisationId_status_idx" ON "Release"("organisationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Release_organisationId_id_key" ON "Release"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ReleaseVersion_releaseId_number_key" ON "ReleaseVersion"("releaseId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "ReleaseVersion_organisationId_releaseId_id_key" ON "ReleaseVersion"("organisationId", "releaseId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Topic_slug_key" ON "Topic"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_slug_key" ON "Tag"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "City_regionId_slug_key" ON "City"("regionId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_organisationId_id_key" ON "MediaAsset"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PublishJob_idempotencyKey_key" ON "PublishJob"("idempotencyKey");

-- CreateIndex
CREATE INDEX "PublishJob_state_scheduledAt_idx" ON "PublishJob"("state", "scheduledAt");

-- CreateIndex
CREATE INDEX "ConsentEvent_userId_createdAt_idx" ON "ConsentEvent"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Package_code_key" ON "Package"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Entitlement_organisationId_id_key" ON "Entitlement"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_organisationId_reference_key" ON "Invoice"("organisationId", "reference");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_organisationId_id_key" ON "Invoice"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_organisationId_id_key" ON "Payment"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DistributionTarget_organisationId_id_key" ON "DistributionTarget"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DistributionTarget_releaseId_destinationId_key" ON "DistributionTarget"("releaseId", "destinationId");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryRecord_targetId_attempt_key" ON "DeliveryRecord"("targetId", "attempt");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryRecord_organisationId_id_key" ON "DeliveryRecord"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StaffInvitation_digest_key" ON "StaffInvitation"("digest");

-- CreateIndex
CREATE INDEX "StaffInvitation_email_idx" ON "StaffInvitation"("email");

-- CreateIndex
CREATE INDEX "ReleaseIndustry_industryId_releaseId_idx" ON "ReleaseIndustry"("industryId", "releaseId");

-- CreateIndex
CREATE INDEX "ReleaseRegion_regionId_releaseId_idx" ON "ReleaseRegion"("regionId", "releaseId");

-- CreateIndex
CREATE INDEX "ReleaseCity_cityId_releaseId_idx" ON "ReleaseCity"("cityId", "releaseId");

-- CreateIndex
CREATE INDEX "ReleaseTopic_topicId_releaseId_idx" ON "ReleaseTopic"("topicId", "releaseId");

-- CreateIndex
CREATE INDEX "ReleaseTag_tagId_releaseId_idx" ON "ReleaseTag"("tagId", "releaseId");

-- AddForeignKey
ALTER TABLE "Release" ADD CONSTRAINT "Release_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseVersion" ADD CONSTRAINT "ReleaseVersion_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseVersion" ADD CONSTRAINT "ReleaseVersion_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "City" ADD CONSTRAINT "City_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseMedia" ADD CONSTRAINT "ReleaseMedia_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseMedia" ADD CONSTRAINT "ReleaseMedia_organisationId_assetId_fkey" FOREIGN KEY ("organisationId", "assetId") REFERENCES "MediaAsset"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_organisationId_releaseId_versionId_fkey" FOREIGN KEY ("organisationId", "releaseId", "versionId") REFERENCES "ReleaseVersion"("organisationId", "releaseId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishJob" ADD CONSTRAINT "PublishJob_organisationId_releaseId_versionId_fkey" FOREIGN KEY ("organisationId", "releaseId", "versionId") REFERENCES "ReleaseVersion"("organisationId", "releaseId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReaderProfile" ADD CONSTRAINT "ReaderProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReaderPreference" ADD CONSTRAINT "ReaderPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "Release"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentEvent" ADD CONSTRAINT "ConsentEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_organisationId_invoiceId_fkey" FOREIGN KEY ("organisationId", "invoiceId") REFERENCES "Invoice"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditLedgerEntry" ADD CONSTRAINT "CreditLedgerEntry_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditLedgerEntry" ADD CONSTRAINT "CreditLedgerEntry_organisationId_paymentId_fkey" FOREIGN KEY ("organisationId", "paymentId") REFERENCES "Payment"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributionTarget" ADD CONSTRAINT "DistributionTarget_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributionTarget" ADD CONSTRAINT "DistributionTarget_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributionTarget" ADD CONSTRAINT "DistributionTarget_organisationId_entitlementId_fkey" FOREIGN KEY ("organisationId", "entitlementId") REFERENCES "Entitlement"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryRecord" ADD CONSTRAINT "DeliveryRecord_organisationId_targetId_fkey" FOREIGN KEY ("organisationId", "targetId") REFERENCES "DistributionTarget"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlacementRecord" ADD CONSTRAINT "PlacementRecord_organisationId_deliveryId_fkey" FOREIGN KEY ("organisationId", "deliveryId") REFERENCES "DeliveryRecord"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffInvitation" ADD CONSTRAINT "StaffInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseIndustry" ADD CONSTRAINT "ReleaseIndustry_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseIndustry" ADD CONSTRAINT "ReleaseIndustry_industryId_fkey" FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseRegion" ADD CONSTRAINT "ReleaseRegion_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseRegion" ADD CONSTRAINT "ReleaseRegion_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseCity" ADD CONSTRAINT "ReleaseCity_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseCity" ADD CONSTRAINT "ReleaseCity_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseTopic" ADD CONSTRAINT "ReleaseTopic_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseTopic" ADD CONSTRAINT "ReleaseTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseTag" ADD CONSTRAINT "ReleaseTag_organisationId_releaseId_fkey" FOREIGN KEY ("organisationId", "releaseId") REFERENCES "Release"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseTag" ADD CONSTRAINT "ReleaseTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION reject_release_version_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Submitted release versions are immutable';
END;
$$;
CREATE TRIGGER release_version_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "ReleaseVersion"
FOR EACH STATEMENT EXECUTE FUNCTION reject_release_version_mutation();
ALTER TABLE "ReleaseVersion" ADD CONSTRAINT positive_revision CHECK (number > 0);
ALTER TABLE "MediaAsset" ADD CONSTRAINT positive_media_size CHECK ("sizeBytes" > 0);
ALTER TABLE "PublishJob" ADD CONSTRAINT nonnegative_attempts CHECK (attempts >= 0);
ALTER TABLE "Release" ADD CONSTRAINT published_has_time CHECK (status <> 'Published' OR "publishedAt" IS NOT NULL);
COMMIT;
