import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  WalletIcon,
} from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import TermHelp from "@/features/glossary/components/TermHelp";
import {
  calculatePercentage,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM, type MonthKey } from "@/lib/month-period";
import { cn } from "@/lib/utils";

import type { DashboardSummary } from "../types";
import {
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./card-link";

// Záporný stav ukážeme s pravým minus, kladný bez znaménka.
function formatBalance(value: number): string {
  return value < 0 ? formatSignedCurrency(value) : formatCurrency(value);
}

/*
 * Vrátí výpočet zůstatku pro nápovědu „?“. Počáteční zůstatek a spoření
 * uvedeme, jen když je peněženka má, nulové řádky by výpočet prodlužovaly.
 */
function walletCalculation(data: DashboardSummary) {
  const { openingBalance, income, expenses } = data.walletTotals;
  const rows = [
    { label: "Příjmy celkem", value: formatSignedCurrency(income) },
    { label: "Výdaje celkem", value: formatSignedCurrency(-expenses) },
  ];

  if (openingBalance !== 0) {
    rows.unshift({
      label: "Počáteční zůstatek",
      value: formatBalance(openingBalance),
    });
  }

  if (data.savingsTotal > 0) {
    rows.push({
      label: "Ve spoření",
      value: formatSignedCurrency(-data.savingsTotal),
    });
  }

  return [
    ...rows,
    { label: "Zůstatek", value: formatBalance(data.walletBalance) },
  ];
}

/**
 * Vykreslí kartu Bilance měsíce: bilanci nahoře, příjmy a výdaje pod ní
 * a dole zůstatek peněženky a peníze ve spoření.
 *
 * Bilance je výsledek příjmů a výdajů, proto má největší váhu.
 */
export default function MonthSummary({
  data,
  walletId,
  monthKey,
}: {
  data: DashboardSummary;
  walletId: string;

  // Šipka vede na transakce stejného měsíce.
  monthKey: MonthKey;
}) {
  const spentShare = calculatePercentage(data.expenses, data.income);

  return (
    /*
     * Vedle vyššího grafu se karta roztáhne. Poslední oddíl proto
     * přichytíme ke spodnímu okraji (`mt-auto`), aby pod ním nezůstalo
     * prázdné místo.
     */
    <Card
      interactive
      className={cn(DASHBOARD_LINKED_CARD_CLASS, "flex flex-col")}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-1.5">
          <h2 className={TEXT.label}>Bilance měsíce</h2>

          <TermHelp
            term="balance"
            calculation={[
              { label: "Příjmy", value: formatCurrency(data.income) },
              { label: "Výdaje", value: formatSignedCurrency(-data.expenses) },
              { label: "Bilance", value: formatSignedCurrency(data.balance) },
            ]}
          />
        </div>

        <DashboardCardDetailLink
          href={`/${walletId}/transakce?${HISTORY_MONTH_QUERY_PARAM}=${monthKey}`}
          label="Zobrazit transakce měsíce"
        />
      </div>

      <p
        className={cn(
          TEXT.display,
          "mt-2",
          data.balance < 0 ? "text-danger" : "text-foreground",
        )}
      >
        {formatSignedCurrency(data.balance)}
      </p>

      {data.income > 0 ? (
        <div className="mt-5">
          <ProgressBar
            value={spentShare}
            tone={data.expenses > data.income ? "danger" : "default"}
          />

          <p className={cn(TEXT.caption, "mt-2")}>
            {data.expenses > data.income
              ? `Výdaje převyšují příjmy o ${formatCurrency(data.expenses - data.income)}`
              : `Utraceno ${spentShare} % příjmů`}
          </p>
        </div>
      ) : (
        <p className={cn(TEXT.caption, "mt-5")}>
          Tento měsíc zatím bez příjmů.
        </p>
      )}

      <dl className="mb-4 mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
        <div>
          <dt
            className={cn(
              TEXT.text,
              "flex items-center gap-1.5 text-foreground-muted",
            )}
          >
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="text-success"
            />
            Příjmy
          </dt>

          <dd className={cn(TEXT.heading, "mt-1 text-success")}>
            {formatCurrency(data.income)}
          </dd>
        </div>

        <div>
          <dt
            className={cn(
              TEXT.text,
              "flex items-center gap-1.5 text-foreground-muted",
            )}
          >
            {/*
             * Červená šipka je protějškem zelené u příjmů. Částku necháme
             * v běžné barvě, výdaj sám o sobě problém není.
             */}
            <ArrowDownRight
              size={16}
              aria-hidden="true"
              className="text-danger"
            />
            Výdaje
          </dt>

          <dd className={cn(TEXT.heading, "mt-1 text-foreground")}>
            {formatCurrency(data.expenses)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto space-y-2.5 border-t border-border pt-4">
        <p
          className={cn(
            TEXT.text,
            "flex items-center justify-between gap-4 text-foreground-muted",
          )}
        >
          <span className="flex items-center gap-1.5">
            <WalletIcon size={16} aria-hidden="true" className="shrink-0" />

            {/* Poslední slovo a „?“ držíme pohromadě, zalomíme jen před nimi. */}
            <span>
              {data.balanceAsOf ? "Zůstatek peněženky" : "Zůstatek"}{" "}
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                {data.balanceAsOf ? `k ${data.balanceAsOf}` : "peněženky"}
                <TermHelp
                  term="walletBalance"
                  calculation={walletCalculation(data)}
                />
              </span>
            </span>
          </span>

          <span
            className={cn(
              TEXT.strong,
              data.walletBalance < 0 ? "text-danger" : "text-foreground",
            )}
          >
            {formatBalance(data.walletBalance)}
          </span>
        </p>

        {/*
         * Odložené peníze nejsou k dispozici, ale uživatel o ně nepřišel,
         * podobně jako zůstatek spořicího účtu vedle běžného.
         */}
        {data.savingsTotal > 0 && (
          <p
            className={cn(
              TEXT.text,
              "flex items-center justify-between gap-4 text-foreground-muted",
            )}
          >
            <span className="flex items-center gap-1.5">
              <PiggyBank size={16} aria-hidden="true" className="shrink-0" />
              Ve spoření
              {data.balanceAsOf && ` k ${data.balanceAsOf}`}
            </span>

            <span className={cn(TEXT.strong, "text-info")}>
              {formatCurrency(data.savingsTotal)}
            </span>
          </p>
        )}
      </div>
    </Card>
  );
}
