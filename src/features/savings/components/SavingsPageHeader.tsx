import type { ReactNode } from "react";

import { PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import PageTabs from "@/components/ui/PageTabs";

import SavingsGuideButton from "./SavingsGuideButton";

/**
 * Vykreslí hlavičku stránky Spoření se záložkami Cíle a Pravidelné
 * vklady, stejně jako mají Transakce Pohyby a Pravidelné platby. Každá
 * záložka si přináší vlastní hlavní akce.
 */
export default function SavingsPageHeader({
  walletId,
  goalNames,
  actions,
  tabsHelp,
  children,
}: {
  walletId: string;

  // Podle názvů cílů průvodce pozná, jestli nabídnout Finanční rezervu.
  goalNames: readonly string[];
  actions?: ReactNode;

  // Nápověda „?“ hned za záložkami.
  tabsHelp?: ReactNode;

  // Obsah pod záložkami, např. souhrn naspořených peněz.
  children?: ReactNode;
}) {
  const base = `/${walletId}/sporeni`;

  return (
    <PageHeader
      title="Spoření"
      rightContent={
        <PageActions>
          <SavingsGuideButton walletId={walletId} goalNames={goalNames} />
          {actions}
        </PageActions>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <PageTabs
            label="Sekce spoření"
            tabs={[
              { href: base, label: "Cíle" },
              { href: `${base}/pravidelne`, label: "Pravidelné vklady" },
            ]}
          />

          {tabsHelp}
        </div>

        {children}
      </div>
    </PageHeader>
  );
}
