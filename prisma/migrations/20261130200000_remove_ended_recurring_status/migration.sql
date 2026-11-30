-- Ukončený plán se nově rovnou smaže (rozhodnuto 30. 11. 2026).
-- Transakce, které plán vytvořil, zůstávají: smažou se jen plán
-- a záznamy jeho termínů (vazba vede od termínu k transakci).
BEGIN;
DELETE FROM "RecurringTransaction" WHERE "status" = 'ENDED';

-- AlterEnum
CREATE TYPE "RecurringTransactionStatus_new" AS ENUM ('ACTIVE', 'PAUSED');
ALTER TABLE "public"."RecurringTransaction" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "RecurringTransaction" ALTER COLUMN "status" TYPE "RecurringTransactionStatus_new" USING ("status"::text::"RecurringTransactionStatus_new");
ALTER TYPE "RecurringTransactionStatus" RENAME TO "RecurringTransactionStatus_old";
ALTER TYPE "RecurringTransactionStatus_new" RENAME TO "RecurringTransactionStatus";
DROP TYPE "public"."RecurringTransactionStatus_old";
ALTER TABLE "RecurringTransaction" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;
