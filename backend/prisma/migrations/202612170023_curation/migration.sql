ALTER TABLE "Release" ADD COLUMN "featureRank" integer NOT NULL DEFAULT 0,
 ADD COLUMN "featureStart" timestamptz, ADD COLUMN "featureEnd" timestamptz,
 ADD CONSTRAINT "feature_interval" CHECK ("featureStart" < "featureEnd");
