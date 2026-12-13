import { CalendarDays } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";

import AuthorBadge from "@/components/ui/AuthorBadge";
import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/dateOnly";

import { formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { RecordAuthor } from "@/lib/recordAuthor";

import type { RecurrenceFrequency, RecurringTransactionStatus } from "../types";

export type RecurringRowAction = "pause" | "resume" | "delete";

/*
 * Co řádek zobrazí – společné pro pravidelnou platbu (Transakce) i
 * pravidelný vklad do spoření (Spoření, SAV-6). Barva částky jako
 * v okolním seznamu: příjem zeleně se „+“, výdaj „−“ (Transakce) a vklad
 * zeleně se „+“ jako ostatní vklady na stránce Spoření (cíl roste).
 */
export interface RecurringRowItem {
  label: string;
  amount: number;
  tone: "income" | "expense" | "deposit";
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;
  nextDate: DateOnlyString;
  endsAt: DateOnlyString | null;
  icon: CategoryIconId;
  color: string;

  // Kdo plán přidal – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
}

const frequencyLabels: Record<RecurrenceFrequency, string> = {
  daily: "Denně",

  weekly: "Týdně",

  monthly: "Měsíčně",

  yearly: "Ročně",
};

const statusLabels: Record<RecurringTransactionStatus, string> = {
  ACTIVE: "Aktivní",

  PAUSED: "Pozastaveno",
};

function formatDateOnly(value: DateOnlyString): string {
  return dateOnlyToUtcDate(value).toLocaleDateString("cs-CZ", {
    day: "numeric",

    month: "numeric",

    year: "numeric",

    timeZone: "UTC",
  });
}

/**
 * Řádek pravidelné platby (rozhodnutí 27): klik kamkoli otevře okno
 * úpravy; Pozastavit / Obnovit a Odstranit jsou v něm. Stav je vidět
 * jako odznak. Řádek nemá vlastní ikony akcí.
 */
export default function RecurringRow({
  item,
  onEdit,
  editLabel,
}: {
  item: RecurringRowItem;
  onEdit: () => void;

  // Popisek tlačítka úpravy pro čtečky, např. „Upravit platbu Nájem“.
  editLabel: string;
}) {
  const nextPaymentDate = formatDateOnly(item.nextDate);

  const endDate = item.endsAt ? formatDateOnly(item.endsAt) : null;

  const scheduleLabel =
    item.status === "ACTIVE"
      ? `Příště ${nextPaymentDate}`
      : `Další termín ${nextPaymentDate}`;

  return (
    <div
      className={cn(
        "group relative",
        "flex items-center justify-between",
        "gap-3 px-4 py-4",
        "transition-colors",
        "hover:bg-surface-hover",
        "md:gap-4 md:px-6",
      )}
    >
      <div className={cn("flex min-w-0 flex-1", "items-center gap-4")}>
        <AuthorBadge author={item.author}>
          <CategoryIcon icon={item.icon} color={item.color} size={40} />
        </AuthorBadge>

        <div className="min-w-0 flex-1">
          {/* Tlačítko úpravy roztažené přes celý řádek. */}
          <button
            type="button"
            onClick={onEdit}
            aria-label={editLabel}
            className={cn(
              ITEM_STRETCHED_CLASS,
              "block max-w-full break-words text-left text-[15px] md:text-base font-extrabold text-foreground",
            )}
          >
            {item.label}
          </button>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="
                inline-flex items-center
                rounded-full
                bg-primary-subtle
                px-2.5 py-1
                text-[10px] font-black
                uppercase tracking-wider
                text-primary
              "
            >
              {frequencyLabels[item.frequency]}
            </span>

            <span
              className={cn(
                "inline-flex items-center",
                "rounded-full",
                "px-2.5 py-1",
                "text-[10px] font-black",
                "uppercase tracking-wider",

                item.status === "ACTIVE" && "bg-success-subtle text-success",

                item.status === "PAUSED" && "bg-primary-subtle text-primary",
              )}
            >
              {statusLabels[item.status]}
            </span>

            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground-muted">
              <CalendarDays
                size={13}
                aria-hidden
                className="text-foreground-disabled"
              />

              {scheduleLabel}
            </span>

            {endDate && (
              <span className="text-xs font-bold text-foreground-muted">
                Do {endDate}
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p
            className={cn(
              "whitespace-nowrap",
              "text-[15px] md:text-base font-black",

              item.tone === "income" && "text-success",
              item.tone === "expense" && "text-foreground",
              item.tone === "deposit" && "text-success",
            )}
          >
            {item.tone === "expense" ? "− " : "+ "}

            {formatCurrency(item.amount)}
          </p>
        </div>
      </div>
    </div>
  );
}
