import Link from "next/link";

import Card from "@/components/ui/Card";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryBarRow from "@/features/categories/components/CategoryBarRow";
import { TRANSACTIONS_CATEGORY_QUERY_PARAM } from "@/features/transactions/constants";
import { formatCurrency } from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM, type MonthKey } from "@/lib/month-period";
import { cn } from "@/lib/utils";

import type { ExpenseCategoryShare } from "../expense-categories";
import {
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./card-link";

/**
 * Vykreslí kartu Výdaje podle kategorií: největší kategorie měsíce jako
 * vodorovné pruhy. Klik na kategorii otevře Transakce stejného měsíce
 * vyfiltrované podle ní.
 */
export default function ExpenseCategoriesCard({
  shares,
  walletId,
  monthKey,
}: {
  shares: ExpenseCategoryShare[];
  walletId: string;
  monthKey: MonthKey;
}) {
  const transactionsHref = `/${walletId}/transakce?${HISTORY_MONTH_QUERY_PARAM}=${monthKey}`;

  return (
    <Card interactive className={DASHBOARD_LINKED_CARD_CLASS}>
      <div className="flex items-start justify-between gap-4">
        <h2 className={TEXT.label}>Výdaje podle kategorií</h2>

        <DashboardCardDetailLink
          href={transactionsHref}
          label="Zobrazit transakce měsíce"
        />
      </div>

      {shares.length === 0 ? (
        <p className={cn(TEXT.text, "mt-4 text-foreground-muted")}>
          V tomto měsíci zatím nejsou žádné výdaje.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {shares.map((share) => {
            const { category } = share;
            const row = (
              <CategoryBarRow
                category={
                  category && {
                    icon: parseCategoryIconId(category.icon, "expense"),
                    color: category.color,
                  }
                }
                name={category?.name ?? "Ostatní"}
                amount={share.amount}
                amountNote={
                  <span className={cn(TEXT.caption, "ml-1.5")}>
                    {share.percent} %
                  </span>
                }
                percent={share.percent}
              />
            );

            return (
              <li key={category?.id ?? "rest"}>
                {category ? (
                  // Odkaz kategorie leží nad vrstvou odkazu celé karty (`relative z-10`).
                  <Link
                    href={`${transactionsHref}&${TRANSACTIONS_CATEGORY_QUERY_PARAM}=${category.id}`}
                    aria-label={`${category.name}: ${formatCurrency(share.amount)}, ${share.percent} % výdajů. Zobrazit transakce kategorie`}
                    className={cn(
                      "group/row relative z-10 -mx-2 block rounded-inner px-2 py-2 transition-colors hover:bg-surface-active",
                      FOCUS_RING.line,
                    )}
                  >
                    {row}
                  </Link>
                ) : (
                  <div className="py-2">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
