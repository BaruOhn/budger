import type { ReactNode } from "react";

import PageHeader from "@/components/ui/PageHeader";
import { PageActions } from "@/components/ui/PageActions";
import PageTabs from "@/components/ui/PageTabs";

/**
 * Hlavička stránky Spoření se záložkami Cíle a Pravidelné vklady
 * (SAV-6) – stejně jako Transakce mají Pohyby a Pravidelné platby.
 * Každá záložka si přináší vlastní hlavní akce.
 */
export default function SavingsPageHeader({
  walletId,
  actions,
  children,
}: {
  walletId: string;

  // Hlavní akce záložky (nový cíl a vklad, nový pravidelný vklad).
  actions?: ReactNode;

  // Obsah pod záložkami (souhrn naspořených peněz u záložky Cíle).
  children?: ReactNode;
}) {
  const base = `/${walletId}/sporeni`;

  return (
    <PageHeader
      title="Spoření"
      rightContent={actions && <PageActions>{actions}</PageActions>}
    >
      <div className="flex flex-col gap-4">
        <PageTabs
          label="Sekce spoření"
          tabs={[
            { href: base, label: "Cíle" },
            { href: `${base}/pravidelne`, label: "Pravidelné vklady" },
          ]}
        />

        {children}
      </div>
    </PageHeader>
  );
}
