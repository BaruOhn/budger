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

// Bez roku: všechny transakce jsou z měsíce rozpočtu, ten je v nadpisu.
function formatTransactionDate(value: DateOnlyString): string {
  return new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(dateOnlyToUtcDate(value));
}

const rowListClassName =
  "flex flex-col divide-y divide-border overflow-hidden rounded-bleed bg-surface";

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

            // Vyřazená transakce je ztlumená, vypínač zůstává výrazný.
            const fadeClass = cn(
              "transition-opacity",
              !isIncluded && "opacity-50",
            );

            return (
              <article
                key={transaction.id}
                /*
                 * Mřížka, aby prvky stály na společných osách. Na mobilu
                 * dva řádky: název | částka, kategorie s datem | vypínač.
                 * Od tabletu jeden: částka a vypínač vedle sebe na středu.
                 */
                className={cn(
                  "grid items-center gap-x-4 gap-y-1 px-4 py-4 md:px-6",
                  "grid-cols-[auto_minmax(0,1fr)_auto]",
                  "md:grid-cols-[auto_minmax(0,1fr)_auto_auto]",
                )}
              >
                <div className={cn("row-span-2", fadeClass)}>
                  <CategoryIcon
                    icon={transaction.categoryIcon}
                    color={transaction.categoryColor}
                    size={40}
                  />
                </div>

                <p
                  id={titleId}
                  className={cn(
                    TEXT.item,
                    "min-w-0 break-words text-foreground",
                    fadeClass,
                  )}
                >
                  {transaction.title}
                </p>

                {/* Výdaj se znaménkem jako v seznamu transakcí (rozhodnutí 19). */}
                <p
                  className={cn(
                    TEXT.heading,
                    "justify-self-end whitespace-nowrap text-foreground md:row-span-2",
                    fadeClass,
                  )}
                >
                  − {formatCurrency(transaction.amount)}
                </p>

                <p
                  className={cn(
                    TEXT.text,
                    "col-start-2 row-start-2 min-w-0 text-foreground-muted",
                    fadeClass,
                  )}
                >
                  {transaction.categoryName}
                  {" · "}
                  {formatTransactionDate(transaction.date)}
                </p>

                <div className="col-start-3 row-start-2 flex justify-self-end md:col-start-4 md:row-span-2 md:row-start-1">
                  <Switch
                    checked={isIncluded}
                    onChange={(included) =>
                      setIncluded(transaction.id, included)
                    }
                    ariaLabel={`Zahrnout do rozpočtu: ${transaction.title}`}
                    ariaDescribedBy={titleId}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
