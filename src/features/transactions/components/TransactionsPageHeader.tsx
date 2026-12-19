import type { ReactNode } from "react";

import Link from "next/link";
import { Upload } from "lucide-react";

import { buttonClasses } from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { PageActions } from "@/components/ui/PageActions";
import PageTabs from "@/components/ui/PageTabs";

/**
 * Hlavička stránky Transakce se záložkami Pohyby a Pravidelné platby
 * a tlačítkem pro nahrání výpisu (rozhodnutí 16 a 17).
 */
export default function TransactionsPageHeader({
  walletId,
  titleMonth,
  tabsAddon,
  tabsHelp,
  actions,
}: {
  walletId: string;

  // Hlavní akce záložky (přidat transakci, novou pravidelnou platbu).
  actions?: ReactNode;

  // Měsíc v nadpisu u záložky Pohyby; pravidelné platby měsíc nemají.
  titleMonth?: ReactNode;

  // Obsah vpravo na řádku se záložkami (pole Hledat u záložky Pohyby).
  tabsAddon?: ReactNode;

  // Nápověda „?“ hned za záložkami (co je pravidelná platba).
  tabsHelp?: ReactNode;
}) {
  const base = `/${walletId}/transakce`;

  return (
    <PageHeader
      title="Transakce"
      titleMonth={titleMonth}
      rightContent={
        <PageActions>
          <Link
            href={`${base}/import`}
            className={buttonClasses({
              variant: "secondary",
              // Na mobilu je nahrání v plovoucím „+“.
              className: "hidden w-auto gap-2 px-5 md:inline-flex",
            })}
          >
            <Upload size={17} aria-hidden="true" />
            Nahrát soubor
          </Link>

          {actions}
        </PageActions>
      }
    >
      {/* Na řádku se záložkami případně pole Hledat (záložka Pohyby). */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <PageTabs
            label="Sekce transakcí"
            tabs={[
              { href: base, label: "Pohyby" },
              { href: `${base}/pravidelne`, label: "Pravidelné platby" },
            ]}
          />

          {tabsHelp}
        </div>

        {tabsAddon}
      </div>
    </PageHeader>
  );
}
