"use client";

import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";

import IncomeExpenseChart, {
  type IncomeExpensePoint,
} from "@/components/charts/IncomeExpenseChart";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { TEXT } from "@/components/ui/typography";

import { buildHistoryHref, type YearTotals } from "../year-summary";

/**
 * Vykreslí graf Napříč lety: příjmy a výdaje každého roku jako sloupce
 * a bilanci jako čáru, stejně jako karta Příjmy a výdaje na Přehledu.
 * Klik na rok ho vybere a porovnávaný rok nechá.
 */
export default function YearsTrendCard({
  walletId,
  yearTotals,
  year,
  compareYear,
}: {
  walletId: string;
  yearTotals: YearTotals[];
  year: number;
  compareYear: number | null;
}) {
  const router = useRouter();
  const points = useMemo(
    (): IncomeExpensePoint[] =>
      yearTotals.map((totals) => ({
        label: String(totals.year),
        income: totals.income,
        expenses: totals.expenses,
        balance: totals.balance,
      })),
    [yearTotals],
  );
  const openYear = useCallback(
    (index: number) =>
      router.push(
        buildHistoryHref(walletId, yearTotals[index].year, compareYear),
      ),
    [compareYear, router, walletId, yearTotals],
  );

  const first = yearTotals.at(0);
  const last = yearTotals.at(-1);

  return (
    <Card className="flex flex-col">
      <h2 className={TEXT.label}>Napříč lety</h2>

      <IncomeExpenseChart
        points={points}
        selectedIndex={yearTotals.findIndex((totals) => totals.year === year)}
        onSelect={openYear}
        ariaLabel={
          first && last
            ? `Příjmy, výdaje a bilance po letech ${first.year}–${last.year}. Kliknutím na rok ho vybereš.`
            : "Příjmy, výdaje a bilance po letech"
        }
        maxBarThickness={36}
        canvasClassName="min-h-64"
        emptyState={
          yearTotals.length > 0 ? undefined : (
            <EmptyState
              className="mt-3 flex-1"
              description="Zatím tu nejsou žádné příjmy ani výdaje."
            />
          )
        }
      />
    </Card>
  );
}
