"use client";

import { useOptimistic, useTransition } from "react";

import { useRouter } from "next/navigation";

import { Receipt } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { useDialog } from "@/components/modals/DialogProvider";

import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import Switch from "@/components/ui/Switch";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/dateOnly";

import { formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import { setBudgetTransactionIncluded } from "../actions";

import type { BudgetTransactionDetail } from "../types";
import { TEXT } from "@/components/ui/typography";

interface BudgetTransactionListProps {
  walletId: string;
  budgetId: string;
  transactions: BudgetTransactionDetail[];

  // Transakce, které by rozpočet sledoval, ale uživatel je vyřadil.
  excludedTransactions: BudgetTransactionDetail[];
}

function formatTransactionDate(value: DateOnlyString): string {
  return new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateOnlyToUtcDate(value));
}

const rowListClassName =
  "flex flex-col divide-y divide-border overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface";

/**
 * Transakce rozpočtu s vypínačem zahrnutí (15. 12. 2026, dřív dvě sekce
 * Zahrnuté / Vyřazené s tlačítky Nezahrnovat / Znovu zahrnout). Jeden
 * seznam od nejnovější, vypínač stejný jako v okně transakce u zahrnutí
 * do rozpočtů. Vyřazená transakce zůstává na svém místě, jen ztlumená –
 * při přepnutí neodskočí do jiné sekce. Vyřazení se nepotvrzuje: jde
 * hned vrátit a samotnou transakci ani ostatní rozpočty nemění.
 */
export default function BudgetTransactionList({
  walletId,
  budgetId,
  transactions,
  excludedTransactions,
}: BudgetTransactionListProps) {
  const router = useRouter();

  const dialog = useDialog();

  const [, startTransition] = useTransition();

  /*
   * Vypínač se přepne hned (optimisticky); po uložení a obnovení dat
   * platí hodnota ze serveru, při chybě se vrátí původní stav.
   */
  const [includedOverrides, setIncludedOverride] = useOptimistic(
    {} as Record<string, boolean>,
    (current, change: { id: string; included: boolean }) => ({
      ...current,
      [change.id]: change.included,
    }),
  );

  const excludedIds = new Set(excludedTransactions.map(({ id }) => id));

  // Oba seznamy dohromady od nejnovější (datum je text RRRR-MM-DD).
  const allTransactions = [...transactions, ...excludedTransactions].sort(
    (a, b) => b.date.localeCompare(a.date),
  );

  const setIncluded = (transactionId: string, included: boolean) => {
    startTransition(async () => {
      setIncludedOverride({ id: transactionId, included });

      const result = await setBudgetTransactionIncluded(
        walletId,
        budgetId,
        transactionId,
        included,
      );

      if (!result.ok) {
        await dialog.alert({
          title: "Rozpočet se nepodařilo upravit",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      // Nové čerpání a součty načte server (akce revaliduje cestu).
      router.refresh();
    });
  };

  return (
    <section className="space-y-4">
      <div>
        <SectionHeading title="Transakce" className="mb-1" />

        {/* Vysvětlivka k vypínači (15. 12. 2026). */}
        <p className={cn(TEXT.text, "text-foreground-muted")}>
          Vypínačem určíš, jestli se transakce počítá do čerpání tohoto
          rozpočtu. Samotnou transakci ani ostatní rozpočty to nezmění.
        </p>
      </div>

      {allTransactions.length === 0 ? (
        <EmptyState
          variant="card"
          icon={Receipt}
          title="Žádné transakce"
          description="Do rozpočtu se automaticky zahrnují výdaje měsíce, které rozpočet sleduje."
        />
      ) : (
        <div className={rowListClassName}>
          {allTransactions.map((transaction) => {
            const isIncluded =
              includedOverrides[transaction.id] ??
              !excludedIds.has(transaction.id);

            const titleId = `budget-transaction-${transaction.id}`;

            return (
              <article
                key={transaction.id}
                className="flex items-center gap-4 px-4 py-4 md:px-6"
              >
                <div
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-4 transition-opacity",
                    !isIncluded && "opacity-50",
                  )}
                >
                  <CategoryIcon
                    icon={transaction.categoryIcon}
                    color={transaction.categoryColor}
                    size={42}
                  />

                  {/*
                   * Částka v prvním řádku vedle názvu – kategorie s datem
                   * pod nimi mají celou šířku a na mobilu se nezalamují.
                   */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        id={titleId}
                        className={cn(
                          TEXT.item,
                          "min-w-0 break-words text-foreground",
                        )}
                      >
                        {transaction.title}
                      </p>

                      {/* Výdaj se znaménkem jako v seznamu transakcí (rozhodnutí 19). */}
                      <p
                        className={cn(
                          TEXT.heading,
                          "whitespace-nowrap text-foreground",
                        )}
                      >
                        − {formatCurrency(transaction.amount)}
                      </p>
                    </div>

                    <p className={cn(TEXT.text, "mt-1 text-foreground-muted")}>
                      {transaction.categoryName}
                      {" · "}
                      {formatTransactionDate(transaction.date)}
                    </p>
                  </div>
                </div>

                <Switch
                  checked={isIncluded}
                  onChange={(included) => setIncluded(transaction.id, included)}
                  ariaLabel={`Zahrnout do rozpočtu: ${transaction.title}`}
                  ariaDescribedBy={titleId}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
