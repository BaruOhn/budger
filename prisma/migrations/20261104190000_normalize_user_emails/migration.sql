-- Normalize stored emails to the same form the application uses
-- (trimmed, lowercase), so login lookups match existing accounts.
-- Fails on the unique constraint if two accounts differ only by case;
-- such accounts must be merged manually first.
UPDATE "User"
SET "email" = lower(trim("email"))
WHERE "email" <> lower(trim("email"));

UPDATE "PasswordResetToken"
SET "email" = lower(trim("email"))
WHERE "email" <> lower(trim("email"));
