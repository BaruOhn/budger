import type { ReactNode } from "react";

import PageHeader from "@/components/ui/PageHeader";
import { PageActions } from "@/components/ui/PageActions";
import PageTabs from "@/components/ui/PageTabs";

/**
 * Vykreslí hlavičku Nastavení peněženky se záložkami a hlavní akcí
 * aktuální záložky v řádku nadpisu.
 */
export default function WalletSettingsHeader({
  walletId,
  actions,
}: {
  walletId: string;
  // Záložka Obecné žádnou akci nemá.
  actions?: ReactNode;
}) {
  const base = `/${walletId}/nastaveni`;

  return (
    <PageHeader
      title="Nastavení peněženky"
      /*
       * Místo pro akci necháváme i bez akce, aby obsah při přepnutí
       * záložky neposkočil. Na mobilu jsou akce v plovoucím „+“.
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
