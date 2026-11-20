-- Řádky potvrzených importů jsou duplicitní s vytvořenými transakcemi
-- a nově se po potvrzení mažou (BE-L6). Stejně se uklidí i starší importy.
-- Hlavička importu (TransactionImport) zůstává.
DELETE FROM "TransactionImportRow" AS r
USING "TransactionImport" AS i
WHERE r."importId" = i."id"
  AND i."status" = 'confirmed';
