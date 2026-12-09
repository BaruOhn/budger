-- Barvy avatara (NEW-8 S1): hex z palety, obě vyplněné, nebo obě prázdné
-- (výchozí avatar podle motivu).

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatarColor" TEXT,
ADD COLUMN     "avatarTextColor" TEXT;

-- Polovičně nastavený avatar nedává smysl – hlídá to databáze.
ALTER TABLE "User" ADD CONSTRAINT "User_avatar_colors_check"
  CHECK (("avatarColor" IS NULL) = ("avatarTextColor" IS NULL));
