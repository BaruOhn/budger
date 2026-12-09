import MonthDropdown from "@/components/ui/MonthDropdown";

import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";
import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";
import TransactionsView from "@/features/transactions/components/TransactionsView";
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

import { resolveHistoryPeriod } from "@/lib/history/period";
import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import OpeningBalancePrompt from "@/features/wallets/components/OpeningBalancePrompt";

type TransactionsSearchParams = Record<string, string | string[] | undefined>;

// Parametr adresy může přijít i vícekrát; použije se první hodnota.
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

  const period = resolveHistoryPeriod(resolvedSearchParams.month);

  const data = await getTransactionsPageData({ walletId, period });

  // Ověření přístupu je v cache, řádek peněženky se znovu nenačítá.
  const { wallet, role } = await requireWalletAccess(walletId);

  /*
   * Po potvrzení importu do peněženky bez počátečního zůstatku se
   * nabídne jeho nastavení podle banky (WAL-1a) – jen vlastníkovi,
   * počáteční zůstatek mění jen on (NEW-8).
   */
  const offerOpeningBalance =
    role === "OWNER" &&
    firstParam(resolvedSearchParams[IMPORT_CONFIRMED_QUERY_PARAM]) ===
      IMPORT_CONFIRMED_QUERY_VALUE &&
    toNumber(wallet.openingBalance) === 0;

  return (
    // Hledání sdílí pole v hlavičce a seznam pod ní (UX2-2).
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

          <TransactionsView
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
