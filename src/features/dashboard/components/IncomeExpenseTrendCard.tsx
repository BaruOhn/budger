"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import IncomeExpenseChart, {
  type IncomeExpensePoint,
} from "@/components/charts/IncomeExpenseChart";
import TrendPeriodControl from "@/components/charts/TrendPeriodControl";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { TEXT } from "@/components/ui/typography";
import { useMonthNavigation } from "@/components/ui/use-month-navigation";
import {
  getEffectiveTrendMonthCount,
  type TrendMonthCount,
} from "@/lib/charts/trend-period";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthName, formatMonthYear } from "@/lib/month-format";
import { EARLIEST_HISTORY_MONTH, type MonthKey } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

import { DASHBOARD_SMALL_LINK_CLASS } from "./card-link";

/**
 * Vykreslí kartu Příjmy a výdaje: sloupce po měsících, čáru bilance
 * a přepínač období. Klik na sloupec přepne Přehled na daný měsíc.
 */
export default function IncomeExpenseTrendCard({
  walletId,
  months,
  selectedMonth,
  searchParams,
  isPaired,
}: {
  walletId: string;

  // 12 měsíců osy grafu od nejstaršího.
  months: MonthTotals[];
  selectedMonth: MonthKey;
  searchParams: SearchParams;

  // Karta stojí ve dvojici s Bilancí měsíce a řídí se její výškou.
  isPaired: boolean;
}) {
  // Volbu uživatele po prvním vykreslení už neměníme.
  const [monthCount, setMonthCount] = useState<TrendMonthCount>(() =>
    getEffectiveTrendMonthCount(months, selectedMonth, 6),
  );
  const { navigateToMonth } = useMonthNavigation(selectedMonth, searchParams);
  const visibleMonths = useMemo(
    () => months.slice(-monthCount),
    [months, monthCount],
  );
  const hasData = visibleMonths.some(
    (month) => month.income > 0 || month.expenses > 0,
  );
  const points = useMemo(
    (): IncomeExpensePoint[] =>
      visibleMonths.map((month) => ({
        label: formatMonthName(month.month, { month: "short" }),
        tooltipTitle: capitalizeFirstLetter(formatMonthYear(month.month)),
        income: month.income,
        expenses: month.expenses,
        balance: month.balance,
      })),
    [visibleMonths],
  );

  // Měsíc před podporovanou historií by výběr měsíce odmítl.
  const canOpenMonth = useCallback(
    (index: number) => visibleMonths[index]?.month >= EARLIEST_HISTORY_MONTH,
    [visibleMonths],
  );
  const openMonth = useCallback(
    (index: number) => navigateToMonth(visibleMonths[index].month),
    [visibleMonths, navigateToMonth],
  );

  return (
    <Card className="@container flex flex-col">
      {/*
       * Přepínač je vyšší než řádek nadpisu, `-mt-3` ho srovná s nadpisem
       * na jednu osu jako šipku v Bilanci. Vedle sebe potřebují 21 rem,
       * na užší kartě dáme přepínač záměrně na vlastní řádek.
       */}
      <div className="flex flex-col items-start gap-3 @[21rem]:flex-row @[21rem]:justify-between @[21rem]:gap-4">
        <h2 className={TEXT.label}>Příjmy a výdaje</h2>

        <TrendPeriodControl
          ariaLabel="Období grafu"
          value={monthCount}
          onChange={setMonthCount}
          className="@[21rem]:-mt-3"
        />
      </div>

      <IncomeExpenseChart
        points={points}
        selectedIndex={visibleMonths.findIndex(
          (month) => month.month === selectedMonth,
        )}
        onSelect={openMonth}
        canSelect={canOpenMonth}
        ariaLabel={`Příjmy, výdaje a bilance za posledních ${monthCount} měsíců. Kliknutím na sloupec zobrazíš daný měsíc.`}
        maxBarThickness={28}
        /*
         * Vedle Bilance má graf jen nejmenší výšku a vyplní zbytek karty.
         * Bilance je nižší, když v ní chybí spoření nebo příjmy. Plátno
         * vyjmeme z toku (`absolute`), jinak by jeho stará výška držela
         * kartu roztaženou i po zúžení okna.
         */
        canvasClassName={cn(
          "min-h-44 [&>canvas]:absolute @[21rem]:min-h-58.5",
          isPaired && "@[49.5rem]/dashboard:min-h-44",
        )}
        // Graf ukazuje nejvýš 12 měsíců, starší data a porovnání let jsou v Historii.
        legendAddon={
          <Link
            href={`/${walletId}/historie`}
            className={DASHBOARD_SMALL_LINK_CLASS}
          >
            Celá historie
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        }
        emptyState={
          hasData ? undefined : (
            <EmptyState
              className="mt-3 flex-1"
              description="Za zvolené období zatím nejsou žádné příjmy ani výdaje."
            />
          )
        }
      />
    </Card>
  );
}
