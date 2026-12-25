import type { ReactNode } from "react";

/**
 * Vykreslí rozvržení Nastavení peněženky se záložkami Obecné, Kategorie,
 * Štítky a Členové.
 *
 * Každá záložka je podstránka a hlavičku (`WalletSettingsHeader`)
 * vykreslí sama, aby v řádku nadpisu měla vlastní hlavní akci.
 */
export default function WalletSettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <div className="flex flex-col gap-6">{children}</div>;
}
