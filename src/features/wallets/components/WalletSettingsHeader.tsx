import type { ReactNode } from "react";

import PageHeader from "@/components/ui/PageHeader";
import { PageActions } from "@/components/ui/PageActions";
import PageTabs from "@/components/ui/PageTabs";

/**
 * Hlavička Nastavení peněženky se záložkami Obecné, Kategorie, Štítky
 * (rozhodnutí 16) a Členové (NEW-8). Každá záložka si přináší vlastní
 * hlavní akci (Nová kategorie, Nový štítek) do řádku nadpisu – stejně
 * jako Transakce a Spoření (`SavingsPageHeader`).
 */
export default function WalletSettingsHeader({
  walletId,
  actions,
}: {
  walletId: string;

  // Hlavní akce záložky; Obecné žádnou nemá.
  actions?: ReactNode;
}) {
  const base = `/${walletId}/nastaveni`;

  return (
    <PageHeader
      title="Nastavení peněženky"
      /*
       * Místo pro akci je vždy (i u Obecné bez akce) a vysoké jako
       * tlačítko, takže se hlavička při přepnutí záložky nezmění
       * a obsah pod ní neposkočí. Na mobilu jsou akce v plovoucím „+“.
       */
      rightContent={
        <div className="hidden min-h-12 items-center md:flex">
          {actions && <PageActions>{actions}</PageActions>}
        </div>
      }
    >
      <PageTabs
        label="Sekce nastavení peněženky"
        tabs={[
          { href: base, label: "Obecné" },
          { href: `${base}/kategorie`, label: "Kategorie" },
          { href: `${base}/stitky`, label: "Štítky" },
          { href: `${base}/clenove`, label: "Členové" },
        ]}
      />
    </PageHeader>
  );
}
