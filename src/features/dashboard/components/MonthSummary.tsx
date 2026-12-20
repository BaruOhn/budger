import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  WalletIcon,
} from "lucide-react";

import Card from "@/components/ui/Card";
import TermHelp from "@/features/glossary/components/TermHelp";
import { TEXT } from "@/components/ui/typography";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  calculatePercentage,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardSummary } from "../types";
import {
  DashboardCardDetailLink,
  DASHBOARD_LINKED_CARD_CLASS,
} from "./card-link";

/*
 * Z čeho se skládá zůstatek (nápověda „?“). Počáteční zůstatek a spoření
 * jen když je peněženka má – nulové řádky by výpočet jen prodlužovaly.
 */
function walletCalculation(data: DashboardSummary) {
  const { openingBalance, income, expenses } = data.walletTotals;

  // Záporná částka s pravým minus, kladný stav bez znaménka.
  const formatBalance = (value: number) =>
    value < 0 ? formatSignedCurrency(value) : formatCurrency(value);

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
 * Příjmy, výdaje a bilance měsíce v jedné kartě.
 *
 * Dřív to byly tři samostatné karty se stejnou váhou. Bilance je
 * ale výsledek příjmů a výdajů, proto je nahoře a obě složky pod ní.
 */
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
    /*
     * Karta je v řádku stejně vysoká jako graf vedle ní. Je-li graf
     * vyšší, poslední oddíl (zůstatek, spoření) se přichytí ke spodnímu
     * okraji (`mt-auto`) – pod ním nezůstane prázdné místo (FE-1).
     */
    <Card
      interactive
      className={cn(DASHBOARD_LINKED_CARD_CLASS, "flex flex-col")}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-1.5">
          <p className={TEXT.label}>Bilance měsíce</p>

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
          href={`/${walletId}/transakce?month=${monthKey}`}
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
        {/* Znaménko jako v seznamech („+ 1 000 Kč“, „− 550,50 Kč“). */}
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
              "text-foreground-muted flex items-center gap-1.5",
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
              "text-foreground-muted flex items-center gap-1.5",
            )}
          >
            {/*
             * Šipka červeně jako protějšek zelené u příjmů; částka
             * zůstává běžnou barvou – výdaj není problém (rozhodnutí 19).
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
        {/* Celkový zůstatek peněženky (FE-5): volné peníze bez spoření. */}
        <p
          className={cn(
            TEXT.text,
            "text-foreground-muted flex items-center justify-between gap-4",
          )}
        >
          <span className="flex items-center gap-1.5">
            <WalletIcon size={16} aria-hidden="true" className="shrink-0" />

            {/*
             * Poslední slovo (u minulého měsíce datum, H4) a „?“ drží
             * pohromadě, zalomí se jen před nimi.
             */}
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
            {/* Záporný zůstatek s pravým minus jako jinde; červeně je problém. */}
            {data.walletBalance < 0
              ? formatSignedCurrency(data.walletBalance)
              : formatCurrency(data.walletBalance)}
          </span>
        </p>

        {/*
         * Odložené peníze (SAV-5): nejsou k dispozici, ale uživatel
         * o ně nepřišel – jako zůstatek spořicího účtu vedle běžného.
         */}
        {data.savingsTotal > 0 && (
          <p
            className={cn(
              TEXT.text,
              "text-foreground-muted flex items-center justify-between gap-4",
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
