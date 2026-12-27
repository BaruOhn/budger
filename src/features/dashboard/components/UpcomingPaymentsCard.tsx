import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatDateOnlyLabel } from "@/lib/date-label";
import type { DateOnlyString } from "@/lib/date-only";
import {
  formatCount,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { UPCOMING_DAYS, type UpcomingPayments } from "../upcoming-payments";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./card-link";

/**
 * Vykreslí kartu Nadcházející platby: nejbližší termíny pravidelných
 * plateb a vkladů a pod nimi součty za celé období.
 *
 * Karta nezávisí na vybraném měsíci, vždy se dívá od dneška dopředu.
 */
export default function UpcomingPaymentsCard({
  upcoming,
  walletId,
  today,
}: {
  upcoming: UpcomingPayments;
  walletId: string;

  // Pro popisky jako „Zítra, 6. prosince“.
  today: DateOnlyString;
}) {
  const href = `/${walletId}/transakce/pravidelne`;

  if (upcoming.totalCount === 0) {
    return (
      <Card>
        <h2 className={TEXT.heading}>Nadcházející platby</h2>

        <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
          V příštích {UPCOMING_DAYS} dnech tě nečeká žádná pravidelná platba.
        </p>

        <Link href={href} className={cn("mt-4", DASHBOARD_CARD_LINK_CLASS)}>
          Pravidelné platby
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  const hiddenCount = upcoming.totalCount - upcoming.items.length;

  return (
    <Card interactive className={DASHBOARD_LINKED_CARD_CLASS}>
      <div className="flex items-start justify-between gap-4">
        <h2 className={TEXT.label}>
          Nadcházející platby · {UPCOMING_DAYS} dní
        </h2>

        <DashboardCardDetailLink href={href} label="Pravidelné platby" />
      </div>

      <ul className="mt-5 flex flex-col gap-4">
        {upcoming.items.map((payment) => {
          const isIncome = payment.type === "income";

          return (
            <li key={payment.key} className="flex items-center gap-3">
              <CategoryIcon
                icon={payment.icon}
                color={payment.color}
                size={32}
              />

              <div className="min-w-0 flex-1">
                <p className={cn(TEXT.strong, "wrap-break-word")}>
                  {payment.name}
                </p>

                <p className={TEXT.caption}>
                  {formatDateOnlyLabel(payment.date, today)}
                </p>
              </div>

              {/*
               * Vklad má „−“ jako v Transakcích, protože z volných peněz
               * odejde. Modrou barvou ho odlišíme od výdaje.
               */}
              <p
                className={cn(
                  TEXT.strong,
                  "shrink-0 whitespace-nowrap",
                  isIncome
                    ? "text-success"
                    : payment.type === "deposit"
                      ? "text-info"
                      : "text-foreground",
                )}
              >
                {formatSignedCurrency(
                  isIncome ? payment.amount : -payment.amount,
                )}
              </p>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 && (
        <p className={cn(TEXT.caption, "mt-3")}>
          a další {formatCount(hiddenCount, "platba", "platby", "plateb")}
        </p>
      )}

      {/* Součty jsou za celé období, ne jen za zobrazené řádky. */}
      <div
        className={cn(
          TEXT.text,
          "mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-4 text-foreground-muted",
        )}
      >
        {upcoming.expenseTotal > 0 && (
          <span>
            Odejde{" "}
            <span className={cn(TEXT.strong, "text-foreground")}>
              {formatSignedCurrency(-upcoming.expenseTotal)}
            </span>
          </span>
        )}

        {upcoming.incomeTotal > 0 && (
          <span>
            Přijde{" "}
            <span className={cn(TEXT.strong, "text-success")}>
              {formatSignedCurrency(upcoming.incomeTotal)}
            </span>
          </span>
        )}

        {/* Vklady nejsou výdaj, do „Odejde“ je proto nepočítáme. */}
        {upcoming.depositTotal > 0 && (
          <span>
            Do spoření{" "}
            <span className={cn(TEXT.strong, "text-info")}>
              {formatCurrency(upcoming.depositTotal)}
            </span>
          </span>
        )}
      </div>
    </Card>
  );
}
