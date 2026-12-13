import Link from "next/link";

import Card from "@/components/ui/Card";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { TRANSACTIONS_CATEGORY_QUERY_PARAM } from "@/features/transactions/constants";
import { displayColor } from "@/lib/displayColor";
import { formatCurrency } from "@/lib/formatters";

import type { ExpenseCategoryShare } from "../expenseCategories";
import {
  DashboardCardDetailLink,
  DASHBOARD_LINKED_CARD_CLASS,
} from "./cardLink";

/**
 * Karta „Výdaje podle kategorií“ (rozhodnutí 18): největší kategorie
 * výdajů měsíce jako vodorovné pruhy. Kliknutí na kategorii otevře
 * Transakce stejného měsíce vyfiltrované podle ní.
 */
export function ExpenseCategoriesCard({
  shares,
  walletId,
  monthKey,
}: {
  shares: ExpenseCategoryShare[];
  walletId: string;
  monthKey: string;
}) {
  const transactionsHref = `/${walletId}/transakce?month=${monthKey}`;

  return (
    <Card interactive className={DASHBOARD_LINKED_CARD_CLASS}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          Výdaje podle kategorií
        </p>

        <DashboardCardDetailLink
          href={transactionsHref}
          label="Zobrazit transakce měsíce"
        />
      </div>

      {shares.length === 0 ? (
        <p className="mt-4 text-sm font-medium text-foreground-muted">
          V tomto měsíci zatím nejsou žádné výdaje.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-1">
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
                  // Souhrn ostatních kategorií nemá vlastní ikonu.
                  <span
                    aria-hidden="true"
                    className="size-9 shrink-0 rounded-2xl bg-surface-subtle"
                  />
                )}

                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 break-words text-sm font-bold text-foreground">
                      {share.category?.name ?? "Ostatní"}
                    </span>

                    <span className="shrink-0 text-sm font-black text-foreground">
                      {formatCurrency(share.amount)}
                      <span className="ml-1.5 text-xs font-bold text-foreground-muted">
                        {share.percent} %
                      </span>
                    </span>
                  </span>

                  {/* Pruh ukazuje podíl na výdajích měsíce. */}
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
                  // relative z-10: nad vrstvou odkazu celé karty, jde kliknout zvlášť.
                  <Link
                    href={`${transactionsHref}&${TRANSACTIONS_CATEGORY_QUERY_PARAM}=${share.category.id}`}
                    aria-label={`${share.category.name}: ${formatCurrency(share.amount)}, ${share.percent} % výdajů. Zobrazit transakce kategorie`}
                    className="relative z-10 -mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-active"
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
