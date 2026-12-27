import type { Metadata } from "next";

import MonthDropdown from "@/components/ui/MonthDropdown";
import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";
import TransactionsClientPage from "@/features/transactions/components/TransactionsClientPage";
import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";
import {
  TransactionSearchField,
  TransactionSearchProvider,
} from "@/features/transactions/components/TransactionSearch";
import {
  IMPORT_CONFIRMED_QUERY_PARAM,
  IMPORT_CONFIRMED_QUERY_VALUE,
  TRANSACTIONS_CATEGORY_QUERY_PARAM,
} from "@/features/transactions/constants";
import { getTransactionsPageData } from "@/features/transactions/queries";
import OpeningBalancePrompt from "@/features/wallets/components/OpeningBalancePrompt";
import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/month-period";

export const metadata: Metadata = { title: "Transakce" };

type TransactionsSearchParams = Record<string, string | string[] | undefined>;

// Parametr adresy může přijít i vícekrát, použijeme první hodnotu.
function firstParam(value: string | string[] | undefined): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

interface TransactionsPageProps {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<TransactionsSearchParams>;
}

export default async function TransactionsPage({
  params,
  searchParams,
}: TransactionsPageProps) {
  const [routeParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const { walletId } = routeParams;
  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );
  const data = await getTransactionsPageData({ walletId, period });

  // Ověření přístupu je v cache, takže řádek peněženky znovu nenačítáme.
  const { wallet, role } = await requireWalletAccess(walletId);

  /*
   * Po importu do peněženky bez počátečního zůstatku nabídneme jeho
   * nastavení podle banky (jen vlastníkovi).
   */
  const offerOpeningBalance =
    role === "OWNER" &&
    firstParam(resolvedSearchParams[IMPORT_CONFIRMED_QUERY_PARAM]) ===
      IMPORT_CONFIRMED_QUERY_VALUE &&
    toNumber(wallet.openingBalance) === 0;

  return (
    // Hledání sdílí pole v hlavičce a seznam pod ní.
    <TransactionSearchProvider>
      <div className="relative">
        <div className="flex w-full flex-col">
          <TransactionsPageHeader
            walletId={walletId}
            actions={
              <AddTransactionAction
                walletId={walletId}
                formOptions={data.formOptions}
              />
            }
            tabsAddon={<TransactionSearchField />}
            titleMonth={
              <MonthDropdown
                pageTitle="Transakce"
                preposition="za"
                value={period.key}
                options={period.availableMonths}
                searchParams={resolvedSearchParams}
              />
            }
          />

          <TransactionsClientPage
            groups={data.groups}
            formOptions={data.formOptions}
            walletId={walletId}
            initialCategoryId={firstParam(
              resolvedSearchParams[TRANSACTIONS_CATEGORY_QUERY_PARAM],
            )}
            selectedMonth={period.key}
            availableMonths={period.availableMonths.map((month) => month.value)}
            searchParams={resolvedSearchParams}
          />
        </div>
      </div>

      {offerOpeningBalance && <OpeningBalancePrompt walletId={walletId} />}
    </TransactionSearchProvider>
  );
}
