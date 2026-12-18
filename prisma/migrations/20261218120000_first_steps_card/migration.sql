-- Karta Přehledu „První kroky“ (UX2-6) je určená pro nové peněženky.
-- Stávajícím členům se uloží jako skrytá, aby se v peněženkách, které
-- už používají (jen jim chybí některý krok), neukázalo uvítání.
-- V nastavení peněženky si ji mohou zapnout.
UPDATE "WalletMember"
SET "hiddenDashboardCards" = array_append("hiddenDashboardCards", 'first-steps')
WHERE NOT ('first-steps' = ANY("hiddenDashboardCards"));
