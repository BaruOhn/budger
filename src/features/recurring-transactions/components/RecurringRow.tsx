import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";

import AuthorBadge from "@/components/ui/AuthorBadge";
import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/date-only";

import { formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import type { RecordAuthor } from "@/lib/record-author";

import type { RecurrenceFrequency, RecurringTransactionStatus } from "../types";
import { TEXT } from "@/components/ui/typography";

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
  daily: "denně",
  weekly: "týdně",
  monthly: "měsíčně",
  yearly: "ročně",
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
 * úpravy; Pozastavit / Obnovit a Smazat jsou v něm. Řádek nemá
 * vlastní ikony akcí ani odznak stavu – ten říká nadpis skupiny
 * (Aktivní / Pozastavené).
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
      : `${item.tone === "deposit" ? "Další vklad" : "Další platba"} ${nextPaymentDate}`;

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

        {/*
         * Na mobilu název | částka a pod nimi termín přes celou šířku,
         * od tabletu je částka uprostřed výšky řádku.
         */}
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 md:gap-x-4">
          {/* Tlačítko úpravy roztažené přes celý řádek. */}
          <button
            type="button"
            onClick={onEdit}
            aria-label={editLabel}
            className={cn(
              ITEM_STRETCHED_CLASS,
              TEXT.item,
              "block max-w-full break-words text-left text-foreground",
            )}
          >
            {item.label}
          </button>

          <p
            className={cn(
              "whitespace-nowrap text-right md:col-start-2 md:row-span-2 md:row-start-1",
              TEXT.heading,

              item.tone === "income" && "text-success",
              item.tone === "expense" && "text-foreground",
              item.tone === "deposit" && "text-success",
            )}
          >
            {item.tone === "expense" ? "− " : "+ "}

            {formatCurrency(item.amount)}
          </p>

          {/* Nejdřív termín příští platby, pak jak často (19. 12. 2026). */}
          <p
            className={cn(
              TEXT.text,
              "col-span-2 mt-0.5 text-foreground-muted md:col-span-1",
            )}
          >
            {[
              scheduleLabel,
              frequencyLabels[item.frequency],
              endDate && `do ${endDate}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}
