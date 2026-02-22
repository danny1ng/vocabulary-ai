ALTER TABLE "Example"
ADD COLUMN "translation" TEXT,
ADD COLUMN "translationLanguage" TEXT;

UPDATE "Example" e
SET
  "translation" = e."text",
  "translationLanguage" = w."language"
FROM "Word" w
WHERE w."id" = e."wordId";

ALTER TABLE "Example"
ALTER COLUMN "translation" SET NOT NULL,
ALTER COLUMN "translationLanguage" SET NOT NULL;
