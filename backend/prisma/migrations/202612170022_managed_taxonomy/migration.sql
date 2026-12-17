ALTER TABLE "Industry"
  ADD COLUMN active boolean NOT NULL DEFAULT TRUE,
  ADD COLUMN "sortOrder" integer NOT NULL DEFAULT 0,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" text NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" text NOT NULL DEFAULT '',
  ADD COLUMN icon text NOT NULL DEFAULT '',
  ADD COLUMN "mergedInto" uuid REFERENCES "Industry"(id) ON DELETE RESTRICT,
  ADD CONSTRAINT "Industry_merge" CHECK ("mergedInto" IS NULL OR (NOT active AND "mergedInto" <> id));

ALTER TABLE "Region"
  ADD COLUMN active boolean NOT NULL DEFAULT TRUE,
  ADD COLUMN "sortOrder" integer NOT NULL DEFAULT 0,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" text NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" text NOT NULL DEFAULT '',
  ADD COLUMN icon text NOT NULL DEFAULT '',
  ADD COLUMN "mergedInto" uuid REFERENCES "Region"(id) ON DELETE RESTRICT,
  ADD CONSTRAINT "Region_merge" CHECK ("mergedInto" IS NULL OR (NOT active AND "mergedInto" <> id));

ALTER TABLE "City"
  ADD COLUMN active boolean NOT NULL DEFAULT TRUE,
  ADD COLUMN "sortOrder" integer NOT NULL DEFAULT 0,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" text NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" text NOT NULL DEFAULT '',
  ADD COLUMN icon text NOT NULL DEFAULT '',
  ADD COLUMN "mergedInto" uuid REFERENCES "City"(id) ON DELETE RESTRICT,
  ADD CONSTRAINT "City_merge" CHECK ("mergedInto" IS NULL OR (NOT active AND "mergedInto" <> id));

ALTER TABLE "Topic"
  ADD COLUMN active boolean NOT NULL DEFAULT TRUE,
  ADD COLUMN "sortOrder" integer NOT NULL DEFAULT 0,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" text NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" text NOT NULL DEFAULT '',
  ADD COLUMN icon text NOT NULL DEFAULT '',
  ADD COLUMN "mergedInto" uuid REFERENCES "Topic"(id) ON DELETE RESTRICT,
  ADD CONSTRAINT "Topic_merge" CHECK ("mergedInto" IS NULL OR (NOT active AND "mergedInto" <> id));

ALTER TABLE "Tag"
  ADD COLUMN managed boolean NOT NULL DEFAULT false,
  ADD COLUMN active boolean NOT NULL DEFAULT TRUE,
  ADD COLUMN "sortOrder" integer NOT NULL DEFAULT 0,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" text NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" text NOT NULL DEFAULT '',
  ADD COLUMN icon text NOT NULL DEFAULT '',
  ADD COLUMN "mergedInto" uuid REFERENCES "Tag"(id) ON DELETE RESTRICT,
  ADD CONSTRAINT "Tag_merge" CHECK ("mergedInto" IS NULL OR (NOT active AND "mergedInto" <> id));

CREATE TABLE "TaxonomyAlias" (path text PRIMARY KEY, target text NOT NULL CHECK (path <> target));
CREATE INDEX "TaxonomyAlias_target_idx" ON "TaxonomyAlias"(target);
