"use client";

import { useMemo } from "react";
import { ChartPie } from "lucide-react";
import DoughnutChart from "@/components/charts/DoughnutChart";
import { useChartThemeColors } from "@/lib/charts/useChartThemeColors";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { MonthlyCategoryExpensesData } from "../types";

function resolveChartColor(color: string | undefined, fallback: string) {
  if (!color) return fallback;

  const trimmedColor = color.trim();

  if (typeof window === "undefined") {
    return trimmedColor;
  }

  if (!trimmedColor.startsWith("var(")) {
    return trimmedColor;
  }

  const variableName = trimmedColor
    .replace(/^var\(/, "")
    .replace(/\)$/, "")
    .split(",")[0]
    .trim();

  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(variableName)
      .trim() || fallback
  );
}

export default function TransactionsChart({
  data,
}: {
  data: MonthlyCategoryExpensesData;
}) {
  const colors = useChartThemeColors();

  const items = useMemo(
    () => data.items.filter((item) => item.amount > 0),
    [data.items]
  );

  const total = Math.max(data.total, 0);

  const segments = useMemo(
    () =>
      items.map((item) => ({
        label: item.categoryName,
        value: item.amount,
        color: resolveChartColor(item.categoryColor, colors.secondary),
      })),
    [items, colors.secondary]
  );

  if (items.length === 0) {
    return (
      <section className="rounded-[40px] border border-border/40 bg-surface p-6 shadow-sm md:p-8">
        <div className="mb-6">
          <p className="text-sm font-bold uppercase tracking-widest text-foreground-muted">
            Výdaje podle kategorií
          </p>
          <h2 className="mt-1 text-2xl font-black text-foreground">
            {data.periodLabel}
          </h2>
        </div>

        <div className="flex flex-col items-center justify-center rounded-4xl border-2 border-dashed border-border/60 bg-background/40 p-10 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-accent">
            <ChartPie size={32} />
          </div>

          <h3 className="text-xl font-black text-foreground">
            Žádné výdaje tento měsíc
          </h3>

          <p className="mt-2 max-w-sm text-sm font-medium text-foreground-muted">
            Jakmile přidáte výdajovou transakci, zobrazí se tady rozložení podle kategorií.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-[40px] border border-border/40 bg-surface p-6 shadow-sm md:p-8">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-foreground-muted">
            Výdaje podle kategorií
          </p>

          <h2 className="mt-1 text-2xl font-black text-foreground">
            {data.periodLabel}
          </h2>
        </div>

        <div className="rounded-2xl border border-border/40 bg-background px-4 py-3">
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
              cutout="66%"
              borderColor={colors.surface}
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
            const color = resolveChartColor(
              item.categoryColor,
              colors.secondary
            );

            const percentage = calculatePercentage(item.amount, total);

            return (
              <div
                key={item.categoryId}
                className="flex items-center justify-between gap-4 rounded-3xl border border-border/40 bg-background/60 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-4 w-4 flex-none rounded-full ring-4 ring-surface"
                    style={{ backgroundColor: color }}
                  />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-foreground">
                      {item.categoryName}
                    </p>
                    <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-foreground-muted">
                      {percentage} % z měsíčních výdajů
                    </p>
                  </div>
                </div>

                <p
                  className={cn(
                    "flex-none text-right text-sm font-black text-foreground",
                    item.amount > total * 0.4 && "text-accent"
                  )}
                >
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