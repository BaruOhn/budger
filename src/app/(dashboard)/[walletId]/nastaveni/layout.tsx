/**
 * Nastavení peněženky se záložkami (rozhodnutí 16): Obecné (včetně
 * nastavení Přehledu), Kategorie a Štítky. Každá záložka je podstránka
 * a vykreslí si hlavičku sama (`WalletSettingsHeader`), aby v řádku
 * nadpisu měla vlastní hlavní akci.
 */
export default function WalletSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex flex-col gap-6 pb-12">{children}</div>;
}
