BEGIN;
CREATE TABLE "ReleaseSlugAlias" (
  slug text PRIMARY KEY,
  "releaseId" uuid NOT NULL REFERENCES "Release"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "wasPublic" boolean NOT NULL DEFAULT false
);
CREATE INDEX "ReleaseSlugAlias_releaseId_idx" ON "ReleaseSlugAlias" ("releaseId");

-- Reserve old URLs before changing generated slugs. Never rewrite a version snapshot.
LOCK TABLE "Release" IN SHARE ROW EXCLUSIVE MODE;
DO $$
DECLARE
  item record;
  publisher text;
  headline text;
  last_word text;
  stem text;
  candidate text;
  serial_no integer;
BEGIN
  FOR item IN
    SELECT r.id, r.slug, r.title, o.name, r."publishedAt"
    FROM "Release" r JOIN organisation o ON o.id = r."organisationId"
    WHERE NOT r."isDemo" AND (r.slug ~ '-[0-9a-f]{8}$'
      OR r.slug IN ('new','options','entitlements','samples')
      OR r.slug ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
    ORDER BY r."createdAt", r.id
  LOOP
    publisher := trim(both '-' from left(regexp_replace(lower(regexp_replace(normalize(item.name, NFKD), '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', '-', 'g'), 36));
    headline := trim(both '-' from regexp_replace(lower(regexp_replace(normalize(item.title, NFKD), '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', '-', 'g'));
    publisher := coalesce(nullif(publisher,''),'publisher');
    headline := coalesce(nullif(headline,''), CASE WHEN trim(item.title) = '' THEN 'untitled-release' ELSE 'article' END);
    last_word := regexp_replace(publisher, '^.*-', '');
    stem := rtrim(left(CASE
      WHEN headline = publisher OR starts_with(headline, publisher || '-') THEN headline
      WHEN starts_with(headline, last_word || '-') THEN publisher || substr(headline, length(last_word)+1)
      ELSE publisher || '-' || headline
    END, 112), '-');
    candidate := stem;
    serial_no := 1;
    WHILE EXISTS (SELECT 1 FROM "Release" WHERE slug = candidate)
       OR EXISTS (SELECT 1 FROM "ReleaseSlugAlias" WHERE slug = candidate)
       OR candidate ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
    LOOP
      serial_no := serial_no + 1;
      candidate := stem || '-' || serial_no;
    END LOOP;
    INSERT INTO "ReleaseSlugAlias" (slug, "releaseId", "wasPublic")
      VALUES (item.slug, item.id, item."publishedAt" IS NOT NULL);
    UPDATE "Release" SET slug = candidate,
      "publicationUrl" = regexp_replace("publicationUrl", '/' || item.slug || '$', '/' || candidate)
      WHERE id = item.id;
  END LOOP;
END $$;
COMMIT;
