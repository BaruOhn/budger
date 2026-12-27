-- Celé řádky výpisu nic nečte a obsahují citlivé údaje, sloupec proto odstraňujeme.
ALTER TABLE "TransactionImportRow" DROP COLUMN "bankRawData";
