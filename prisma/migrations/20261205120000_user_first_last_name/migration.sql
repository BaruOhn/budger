-- Jméno a příjmení ve vlastních sloupcích místo jednoho "name" (MOD1d).
ALTER TABLE "User" ADD COLUMN "firstName" TEXT,
ADD COLUMN "lastName" TEXT;

-- Stávající jména: první slovo = jméno, zbytek = příjmení (stejně jako
-- je dosud dělila stránka Profil). Prázdné hodnoty zůstanou NULL.
UPDATE "User"
SET
  "firstName" = NULLIF(substring(btrim("name") from '^(\S+)'), ''),
  "lastName" = NULLIF(
    regexp_replace(
      btrim(substring(btrim("name") from '^\S+\s+(.*)$')),
      '\s+',
      ' ',
      'g'
    ),
    ''
  )
WHERE "name" IS NOT NULL;

ALTER TABLE "User" DROP COLUMN "name";
