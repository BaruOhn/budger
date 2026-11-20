-- Seed vytvářel demo import s neplatným bankId „demo-bank“, se kterým
-- kontrola importu spadne. Rozpracované importy jsou nově vidět
-- v seznamu na stránce Nahrát soubor, proto se opraví na „universal“.
UPDATE "TransactionImport"
SET "bankId" = 'universal'
WHERE "bankId" = 'demo-bank';
