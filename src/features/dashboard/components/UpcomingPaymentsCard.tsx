import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import { HEADING } from "@/components/ui/headings";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatDateOnlyLabel } from "@/lib/dateLabel";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { UPCOMING_DAYS, type UpcomingPayments } from "../upcomingPayments";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./cardLink";

/**
 * Nadcházející pravidelné platby (UX2-5): nejbližší termíny v příštích
 * 30 dnech (i pravidelné vklady do spoření) a pod nimi součty výdajů,
 * příjmů a vkladů za celé období. Nezávisí
 * na vybraném měsíci – vždy se dívá od dneška dopředu. Šipka vede na
 * záložku Pravidelné platby.
 */
export function UpcomingPaymentsCard({
  upcoming,
  walletId,
  today,
}: {
  upcoming: UpcomingPayments;
  walletId: string;
  // Dnešní datum (YYYY-MM-DD) pro popisky „Zítra, …“.
  today: string;
}) {
  const href = `/${walletId}/transakce/pravidelne`;

  if (upcoming.totalCount === 0) {
    return (
      <Card>
        <h2 className={HEADING.card}>Nadcházející platby</h2>

        <p className="mt-2 text-sm font-medium text-foreground-muted">
          V příštích {UPCOMING_DAYS} dnech tě nečeká žádná pravidelná platba.
        </p>

        <Link href={href} className={`mt-4 ${DASHBOARD_CARD_LINK_CLASS}`}>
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
        {/*
         * Štítek karty malými verzálkami jako u ostatních karet Přehledu
         * (rozhodnutí 19), období v něm.
         */}
        <h2 className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          Nadcházející platby · {UPCOMING_DAYS} dní
        </h2>

        <DashboardCardDetailLink href={href} label="Pravidelné platby" />
      </div>

      <ul className="mt-4 flex flex-col gap-3">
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
                <p className="break-words text-sm font-bold text-foreground">
                  {payment.name}
                </p>

                <p className="text-xs font-medium text-foreground-muted">
                  {formatDateOnlyLabel(payment.date, today)}
                </p>
              </div>

              {/*
               * Příjem zeleně se „+“, výdaj běžně s „−“ (rozhodnutí 19),
               * vklad do spoření modře s „−“ jako v Transakcích (SAV-4):
               * z volných peněz odejde, ale není to výdaj.
               */}
              <p
                className={cn(
                  "shrink-0 whitespace-nowrap text-sm font-black",
                  isIncome
                    ? "text-success"
                    : payment.type === "deposit"
                      ? "text-info"
                      : "text-foreground",
                )}
              >
                {isIncome ? "+ " : "− "}
                {formatCurrency(payment.amount)}
              </p>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 && (
        <p className="mt-3 text-xs font-medium text-foreground-muted">
          a další {hiddenCount}{" "}
          {hiddenCount === 1 ? "platba" : hiddenCount < 5 ? "platby" : "plateb"}
        </p>
      )}

      {/* Součty za celé období, ne jen za zobrazené řádky. */}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-sm font-bold text-foreground-muted">
        {upcoming.expenseTotal > 0 && (
          <span>
            Odejde{" "}
            <span className="text-foreground">
              − {formatCurrency(upcoming.expenseTotal)}
            </span>
          </span>
        )}

        {upcoming.incomeTotal > 0 && (
          <span>
            Přijde{" "}
            <span className="text-success">
              + {formatCurrency(upcoming.incomeTotal)}
            </span>
          </span>
        )}

        {/* Vklady zvlášť, nejsou součástí „Odejde“ (rozhodnutí 2, SAV-6). */}
        {upcoming.depositTotal > 0 && (
          <span>
            Do spoření{" "}
            <span className="text-info">
              {formatCurrency(upcoming.depositTotal)}
            </span>
          </span>
        )}
      </div>
    </Card>
  );
}
