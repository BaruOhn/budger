"use client";

import { useMemo } from "react";
import { ChartPie } from "lucide-react";

import DoughnutChart from "@/components/charts/DoughnutChart";

import {
  calculatePercentage,
  formatCurrency,
} from "@/lib/formatters";

import { MonthlyCategoryExpensesData } from "../types";
import TransactionIcon from "./TransactionIcon";

export default function TransactionsChart({
  data,
}: {
  data: MonthlyCategoryExpensesData;
}) {

  const items = useMemo(
    () =>
      data.items.filter(
        (item) => item.amount > 0,
      ),
    [data.items],
  );

  const total = Math.max(data.total, 0);

  const segments = useMemo(
    () =>
      items.map((item) => ({
        label:
          item.categoryName,
        value: item.amount,
        color:
          item.categoryColor,
      })),
    [items],
  );

  if (items.length === 0) {
    return (
      <section className="py-6 md:py-8">
        <div className="mb-6">
          <p className="text-sm font-bold uppercase tracking-widest text-foreground-muted">
            Výdaje podle kategorií
          </p>

          <h2 className="mt-1 text-2xl font-black text-foreground">
            {data.periodLabel}
          </h2>
        </div>

        <div className="flex flex-col items-center justify-center rounded-l-3xl border-2 border-dashed border-r-0 border-border-strong bg-surface-subtle p-10 text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-3xl bg-primary-subtle text-primary">
            <ChartPie size={32} />
          </div>

          <h3 className="text-xl font-black text-foreground">
            Žádné výdaje tento měsíc
          </h3>

          <p className="mt-2 max-w-sm text-sm font-medium text-foreground-muted">
            Jakmile přidáte výdajovou transakci,
            zobrazí se tady rozložení podle
            kategorií.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 md:p-8">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-foreground-muted">
            Výdaje podle kategorií
          </p>

          <h2 className="mt-1 text-2xl font-black text-foreground">
            {data.periodLabel}
          </h2>
        </div>

        <div className="rounded-3xl bg-surface-subtle px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Celkem utraceno
          </p>

          <p className="mt-1 text-xl font-black text-foreground">
            {formatCurrency(total)}
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,360px)_1fr] lg:items-center">
        <div className="flex justify-center">
          <div className="relative h-64 w-64 md:h-72 md:w-72">
            <DoughnutChart
              ariaLabel="Výdaje podle kategorií za aktuální měsíc"
              segments={segments}
              className="h-full w-full"
              cutout="46%"
              tooltipValueFormatter={formatCurrency}
            />

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
                Celkem
              </p>

              <p className="mt-1 max-w-36 text-lg font-black text-foreground">
                {formatCurrency(total)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          {items.map((item) => {
            const percentage =
              calculatePercentage(
                item.amount,
                total,
              );

            return (
              <div
                key={item.categoryId}
                className="flex items-center justify-between gap-4 rounded-3xl bg-surface-subtle p-4 transition-colors hover:bg-surface-hover"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <TransactionIcon
                    icon={item.categoryIcon}
                    color={item.categoryColor}
                    size={36}
                  />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-foreground">
                      {item.categoryName}
                    </p>

                    <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-foreground-muted">
                      {percentage} % z měsíčních
                      výdajů
                    </p>
                  </div>
                </div>

                <p className="flex-none text-right text-sm font-black text-foreground">
                  {formatCurrency(item.amount)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}