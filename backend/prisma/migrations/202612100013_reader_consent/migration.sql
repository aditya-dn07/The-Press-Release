BEGIN;
ALTER TABLE "ConsentEvent" ADD COLUMN source text;
CREATE FUNCTION deny_consent_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Consent events cannot be edited'; END; $$;
CREATE TRIGGER consent_no_update BEFORE UPDATE ON "ConsentEvent" FOR EACH STATEMENT EXECUTE FUNCTION deny_consent_update();
COMMIT;
