import Link from "next/link";

import Card from "@/components/ui/Card";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { TRANSACTIONS_CATEGORY_QUERY_PARAM } from "@/features/transactions/constants";
import { displayColor } from "@/lib/display-color";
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
            const content = (
              <>
                {share.category ? (
                  <CategoryIcon
                    icon={parseCategoryIconId(share.category.icon, "expense")}
                    color={share.category.color}
                    size={36}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="size-9 shrink-0 rounded-inner bg-surface-subtle"
                  />
                )}

                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(TEXT.strong, "min-w-0 wrap-break-word")}
                    >
                      {share.category?.name ?? "Ostatní"}
                    </span>

                    <span className={cn(TEXT.strong, "shrink-0")}>
                      {formatCurrency(share.amount)}
                      <span className={cn(TEXT.caption, "ml-1.5")}>
                        {share.percent} %
                      </span>
                    </span>
                  </span>

                  {/* Malý podíl dostane aspoň 2 %, aby pruh nezmizel úplně. */}
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface-subtle">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(share.percent, 2)}%`,
                        backgroundColor: share.category
                          ? displayColor(share.category.color)
                          : "var(--foreground-muted)",
                      }}
                    />
                  </span>
                </span>
              </>
            );

            return (
              <li key={share.category?.id ?? "rest"}>
                {share.category ? (
                  // Odkaz kategorie leží nad vrstvou odkazu celé karty (`relative z-10`).
                  <Link
                    href={`${transactionsHref}&${TRANSACTIONS_CATEGORY_QUERY_PARAM}=${share.category.id}`}
                    aria-label={`${share.category.name}: ${formatCurrency(share.amount)}, ${share.percent} % výdajů. Zobrazit transakce kategorie`}
                    className={cn(
                      "relative z-10 -mx-2 flex items-center gap-3 rounded-inner px-2 py-2 transition-colors hover:bg-surface-active",
                      FOCUS_RING.line,
                    )}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 py-2">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
