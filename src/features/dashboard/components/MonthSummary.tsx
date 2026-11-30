import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  PiggyBank,
  WalletIcon,
} from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardSummary } from "../types";

/**
 * Příjmy, výdaje a bilance měsíce v jedné kartě.
 *
 * Dřív to byly tři samostatné karty se stejnou váhou. Bilance je
 * ale výsledek příjmů a výdajů, proto je nahoře a obě složky pod ní.
 */
const linkClassName =
  "inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover";

export function MonthSummary({
  data,
  walletId,
  monthKey,
}: {
  data: DashboardSummary;
  walletId: string;

  // Odkaz vede na transakce stejného měsíce.
  monthKey: string;
}) {
  const spentShare = calculatePercentage(data.expenses, data.income);

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          Bilance měsíce
        </p>

        <Link
          href={`/${walletId}/transakce?month=${monthKey}`}
          className={linkClassName}
        >
          Transakce
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <p
        className={cn(
          "mt-2 text-4xl font-black tracking-tight",
          data.balance < 0 ? "text-danger" : "text-foreground",
        )}
      >
        {data.balance > 0 && "+"}
        {formatCurrency(data.balance)}
      </p>

      {data.income > 0 ? (
        <div className="mt-5">
          <ProgressBar
            value={spentShare}
            tone={data.expenses > data.income ? "danger" : "default"}
          />

          <p className="mt-2 text-xs font-bold text-foreground-muted">
            {data.expenses > data.income
              ? `Výdaje převyšují příjmy o ${formatCurrency(data.expenses - data.income)}`
              : `Utraceno ${spentShare} % příjmů`}
          </p>
        </div>
      ) : (
        <p className="mt-5 text-xs font-bold text-foreground-muted">
          Tento měsíc zatím bez příjmů.
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
        <div>
          <dt className="flex items-center gap-1.5 text-sm font-bold text-foreground-muted">
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="text-success"
            />
            Příjmy
          </dt>

          <dd className="mt-1 text-xl font-black text-success">
            {formatCurrency(data.income)}
          </dd>
        </div>

        <div>
          <dt className="flex items-center gap-1.5 text-sm font-bold text-foreground-muted">
            <ArrowDownRight
              size={16}
              aria-hidden="true"
              className="text-danger"
            />
            Výdaje
          </dt>

          <dd className="mt-1 text-xl font-black text-foreground">
            {formatCurrency(data.expenses)}
          </dd>
        </div>
      </dl>

      {/* Odložené peníze nejsou výdaj, proto jsou mimo bilanci (rozhodnutí 2). */}
      {data.saved !== 0 && (
        <p className="mt-4 flex items-center gap-1.5 text-sm font-bold text-foreground-muted">
          <PiggyBank size={16} aria-hidden="true" className="text-primary" />
          {data.saved > 0
            ? `Odloženo do spoření ${formatCurrency(data.saved)}${
                data.income > 0
                  ? ` (${calculatePercentage(data.saved, data.income)} % příjmů)`
                  : ""
              }`
            : `Vybráno ze spoření ${formatCurrency(-data.saved)}`}
        </p>
      )}

      {/* Celkový zůstatek peněženky (FE-5): volné peníze bez spoření. */}
      <p className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4 text-sm font-bold text-foreground-muted">
        <span className="flex items-center gap-1.5">
          <WalletIcon size={16} aria-hidden="true" />
          Zůstatek peněženky
        </span>

        <span
          className={cn(
            "font-black",
            data.walletBalance < 0 ? "text-danger" : "text-foreground",
          )}
        >
          {formatCurrency(data.walletBalance)}
        </span>
      </p>
    </Card>
  );
}
