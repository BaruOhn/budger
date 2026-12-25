-- Poznámka rozpočtu nešla v aplikaci zadat, sloupec proto odstraňujeme.
ALTER TABLE "Budget" DROP COLUMN "note";
