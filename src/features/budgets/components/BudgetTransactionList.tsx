"use client";

import {
  useState,
  useTransition,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  EyeOff,
} from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import SectionHeading from "@/components/ui/SectionHeading";

import {
  dateOnlyToUtcDate,
  type DateOnlyString,
} from "@/lib/dateOnly";

import {
  formatCurrency,
} from "@/lib/formatters";

import {
  cn,
} from "@/lib/utils";

import {
  setBudgetTransactionIncluded,
} from "../actions";

import type {
  BudgetTransactionDetail,
} from "../types";

interface BudgetTransactionListProps {
  walletId: string;
  budgetId: string;
  transactions: BudgetTransactionDetail[];
}

function formatTransactionDate(
  value: DateOnlyString,
): string {
  return new Intl.DateTimeFormat(
    "cs-CZ",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(
    dateOnlyToUtcDate(
      value,
    ),
  );
}

export default function BudgetTransactionList({
  walletId,
  budgetId,
  transactions,
}: BudgetTransactionListProps) {
  const router =
    useRouter();

  const [
    pendingTransactionId,
    setPendingTransactionId,
  ] = useState<string | null>(
    null,
  );

  const [
    isPending,
    startTransition,
  ] = useTransition();

  const excludeTransaction = (
    transactionId: string,
  ) => {
    const confirmed =
      window.confirm(
        "Transakce bude odstraněna pouze z tohoto rozpočtu. Samotný záznam transakce zůstane zachovaný. Pokračovat?",
      );

    if (!confirmed) {
      return;
    }

    setPendingTransactionId(
      transactionId,
    );

    startTransition(
      async () => {
        try {
          await setBudgetTransactionIncluded(
            walletId,
            budgetId,
            transactionId,
            false,
          );

          /*
           * Server action revaliduje cestu.
           * Refresh načte nová serverová data
           * a vyloučená transakce zmizí ze seznamu.
           */
          router.refresh();
        } catch (error) {
          console.error(
            "Chyba při vyloučení transakce:",
            error,
          );

          alert(
            "Transakci se nepodařilo z rozpočtu odebrat.",
          );
        } finally {
          setPendingTransactionId(
            null,
          );
        }
      },
    );
  };

  return (
    <section className="space-y-4">
      <SectionHeading title="Zahrnuté transakce" />

      {transactions.length === 0 ? (
        <div
          className={cn(
            "rounded-3xl border border-border",
            "bg-surface px-6 py-10",
            "text-center",
          )}
        >
          <p className="font-bold text-foreground">
            Žádné zahrnuté transakce
          </p>

          <p className="mt-2 text-sm font-semibold text-foreground-muted">
            Do rozpočtu se automaticky zahrnou výdaje z nastavených kategorií.
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {transactions.map(
            (transaction) => {
              const isRemoving =
                isPending &&
                pendingTransactionId ===
                  transaction.id;

              return (
                <article
                  key={
                    transaction.id
                  }
                  className="flex flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:px-6"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <CategoryIcon
                      icon={
                        transaction.categoryIcon
                      }
                      color={
                        transaction.categoryColor
                      }
                      size={42}
                    />

                    <div className="min-w-0">
                      <p className="truncate font-black text-foreground">
                        {
                          transaction.title
                        }
                      </p>

                      <p className="mt-1 text-sm font-semibold text-foreground-muted">
                        {
                          transaction.categoryName
                        }
                        {" · "}
                        {formatTransactionDate(
                          transaction.date,
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 md:justify-end">
                    <p className="whitespace-nowrap font-black text-danger">
                      −{" "}
                      {formatCurrency(
                        transaction.amount,
                      )}
                    </p>

                    <button
                      type="button"
                      disabled={
                        isPending
                      }
                      aria-label={`Nezahrnovat transakci ${transaction.title} v tomto rozpočtu`}
                      onClick={() =>
                        excludeTransaction(
                          transaction.id,
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-2",
                        "rounded-3xl px-4 py-2",
                        "text-sm font-black",
                        "text-foreground-muted",
                        "transition-[background-color,color,opacity]",
                        "hover:bg-danger-subtle hover:text-danger",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                      )}
                    >
                      <EyeOff
                        size={17}
                        aria-hidden="true"
                      />

                      {isRemoving
                        ? "Odebírám…"
                        : "Nezahrnovat"}
                    </button>
                  </div>
                </article>
              );
            },
          )}
        </div>
      )}
    </section>
  );
}