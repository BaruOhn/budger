import type { Metadata } from "next";

import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import DashboardCards from "@/features/dashboard/components/DashboardCards";
import FirstSteps from "@/features/dashboard/components/FirstSteps";
import WalletNewsCard from "@/features/dashboard/components/WalletNewsCard";
import { getDashboardData } from "@/features/dashboard/queries";
import { getWalletNews } from "@/features/dashboard/wallet-news-queries";
import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";
import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/month-period";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Přehled" };

/** Vykreslí Přehled peněženky: karty vybraného měsíce v mozaice. */
export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ walletId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );
  const [data, news] = await Promise.all([
    getDashboardData({ walletId, period }),
    getWalletNews(walletId),
  ]);

  return (
    <div className="relative flex flex-col">
      <PageHeader
        title="Přehled"
        rightContent={<AddTransactionAction walletId={walletId} />}
        titleMonth={
          <MonthDropdown
            pageTitle="Přehled"
            preposition="za"
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
      />

      {/*
       * Karty Přehledu mají okraj i vpravo. Počet sloupců řídí šířka obsahu, kterou mění
       * i postranní panel, proto kontejner. Kontejnerem není celá stránka,
       * uvnitř by plovoucí „+“ (`fixed`) nebyl připnutý k obrazovce.
       * `data-wide-content` dovolí Přehledu být na velkém monitoru širší,
       * aby tři sloupce karet nebyly úzké.
       */}
      <div
        data-wide-content
        className={cn("@container/dashboard", PAGE_GUTTER_RIGHT)}
      >
        {/*
         * Novinky jsou po návratu první informace, proto stojí nad kartami.
         * Skrýt je nejde, ukážou se jen, když ostatní něco změnili. Nové
         * novinky kartu díky klíči znovu zobrazí.
         */}
        {news && (
          <div className="mb-6">
            <WalletNewsCard
              key={news.loadedAt}
              walletId={walletId}
              news={news}
            />
          </div>
        )}

        {data.firstSteps && (
          <div className="mb-6">
            <FirstSteps walletId={walletId} state={data.firstSteps} />
          </div>
        )}

        <DashboardCards
          walletId={walletId}
          data={data}
          monthKey={period.key}
          searchParams={resolvedSearchParams}
        />
      </div>
    </div>
  );
}
