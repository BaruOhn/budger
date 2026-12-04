"use client";

import { useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { EyeOff, RotateCcw } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { useDialog } from "@/components/modals/DialogProvider";

import SectionHeading from "@/components/ui/SectionHeading";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/dateOnly";

import { formatExactCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import { setBudgetTransactionIncluded } from "../actions";

import type { BudgetTransactionDetail } from "../types";

interface BudgetTransactionListProps {
  walletId: string;
  budgetId: string;
  transactions: BudgetTransactionDetail[];

  // Vyřazené transakce; sekce se zobrazí, jen když nějaké jsou.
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
  "flex flex-col divide-y divide-border overflow-hidden rounded-l-3xl bg-surface";

const actionButtonClassName = cn(
  "inline-flex items-center gap-2",
  "rounded-3xl px-4 py-2",
  "text-sm font-black",
  "text-foreground-muted",
  "transition-[background-color,color,opacity]",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

export default function BudgetTransactionList({
  walletId,
  budgetId,
  transactions,
  excludedTransactions,
}: BudgetTransactionListProps) {
  const router = useRouter();

  const dialog = useDialog();

  const [pendingTransactionId, setPendingTransactionId] = useState<
    string | null
  >(null);

  const [isPending, startTransition] = useTransition();

  /*
   * Zahrnutí i vyřazení volá stejnou serverovou akci. Vyřazení se
   * potvrzuje, vrácení ne – nic se jím neztratí a jde vzít zpět.
   */
  const setIncluded = async (transactionId: string, included: boolean) => {
    if (!included) {
      const confirmed = await dialog.confirm({
        title: "Vyřadit z rozpočtu?",
        description:
          "Transakce se odebere pouze z tohoto rozpočtu. Samotný záznam transakce zůstane zachovaný.",
        tone: "warning",
        confirmLabel: "Vyřadit",
        cancelLabel: "Ponechat",
      });

      if (!confirmed) {
        return;
      }
    }

    setPendingTransactionId(transactionId);

    startTransition(async () => {
      const result = await setBudgetTransactionIncluded(
        walletId,
        budgetId,
        transactionId,
        included,
      );

      setPendingTransactionId(null);

      if (!result.ok) {
        await dialog.alert({
          title: "Rozpočet se nepodařilo upravit",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      /*
       * Server action revaliduje cestu.
       * Refresh načte nová serverová data
       * a transakce se přesune do druhého seznamu.
       */
      router.refresh();
    });
  };

  const renderRow = (
    transaction: BudgetTransactionDetail,
    isExcluded: boolean,
  ) => {
    const isSaving = isPending && pendingTransactionId === transaction.id;

    return (
      <article
        key={transaction.id}
        className="flex flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:px-6"
      >
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center gap-4",
            isExcluded && "opacity-60",
          )}
        >
          <CategoryIcon
            icon={transaction.categoryIcon}
            color={transaction.categoryColor}
            size={42}
          />

          <div className="min-w-0">
            <p className="truncate font-black text-foreground">
              {transaction.title}
            </p>

            <p className="mt-1 text-sm font-semibold text-foreground-muted">
              {transaction.categoryName}
              {" · "}
              {formatTransactionDate(transaction.date)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 md:justify-end">
          <p
            className={cn(
              "whitespace-nowrap font-black",
              // Výdaj běžnou barvou se znaménkem jako v seznamu transakcí
              // (rozhodnutí 19), částka s haléři, když nějaké má (R3).
              isExcluded ? "text-foreground-muted" : "text-foreground",
            )}
          >
            − {formatExactCurrency(transaction.amount)}
          </p>

          {isExcluded ? (
            <button
              type="button"
              disabled={isPending}
              aria-label={`Znovu zahrnout transakci ${transaction.title} do tohoto rozpočtu`}
              onClick={() => setIncluded(transaction.id, true)}
              className={cn(
                actionButtonClassName,
                "hover:bg-primary-subtle hover:text-primary",
              )}
            >
              <RotateCcw size={17} aria-hidden="true" />

              {isSaving ? "Vracím…" : "Znovu zahrnout"}
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending}
              aria-label={`Nezahrnovat transakci ${transaction.title} v tomto rozpočtu`}
              onClick={() => setIncluded(transaction.id, false)}
              className={cn(
                actionButtonClassName,
                "hover:bg-danger-subtle hover:text-danger",
              )}
            >
              <EyeOff size={17} aria-hidden="true" />

              {isSaving ? "Odebírám…" : "Nezahrnovat"}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <>
      <section className="space-y-4">
        <SectionHeading title="Zahrnuté transakce" />

        {transactions.length === 0 ? (
          <div
            className={cn(
              "rounded-l-3xl",
              "bg-surface px-6 py-10",
              "text-center",
            )}
          >
            <p className="font-bold text-foreground">
              Žádné zahrnuté transakce
            </p>

            <p className="mt-2 text-sm font-semibold text-foreground-muted">
              Do rozpočtu se automaticky zahrnují výdaje měsíce, které rozpočet
              sleduje.
            </p>
          </div>
        ) : (
          <div className={rowListClassName}>
            {transactions.map((transaction) => renderRow(transaction, false))}
          </div>
        )}
      </section>

      {excludedTransactions.length > 0 && (
        <section className="space-y-4">
          <SectionHeading title="Vyřazené transakce" />

          <p className="text-sm font-semibold text-foreground-muted">
            Do čerpání tohoto rozpočtu se nepočítají. Ostatní rozpočty ani
            samotné transakce to neovlivní.
          </p>

          <div className={rowListClassName}>
            {excludedTransactions.map((transaction) =>
              renderRow(transaction, true),
            )}
          </div>
        </section>
      )}
    </>
  );
}
