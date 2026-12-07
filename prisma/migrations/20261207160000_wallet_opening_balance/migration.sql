-- Počáteční zůstatek peněženky (WAL-1); stávající peněženky mají 0.
ALTER TABLE "Wallet" ADD COLUMN "openingBalance" DECIMAL(12,2) NOT NULL DEFAULT 0;
