import { AMOUNT_TONE_CLASS } from "@/components/ui/amount-tone";
import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { formatDateOnlyShort } from "@/lib/date-label";
import type { DateOnlyString } from "@/lib/date-only";
import { formatSignedCurrency } from "@/lib/formatters";
import type { RecordAuthor } from "@/lib/record-author";
import { cn } from "@/lib/utils";

import { RECURRENCE_FREQUENCY_ADVERBS } from "../constants";
import type { RecurrenceFrequency, RecurringTransactionStatus } from "../types";

/*
 * Částka má barvu jako v okolním seznamu: příjem zeleně se „+“, výdaj
 * „−“ a vklad zeleně se „+“ jako ostatní vklady na stránce Spoření.
 */
interface RecurringRowItem {
  label: string;
  amount: number;
  tone: "income" | "expense" | "deposit";
  frequency: RecurrenceFrequency;
  status: RecurringTransactionStatus;
  nextDate: DateOnlyString;
  endsAt: DateOnlyString | null;
  icon: CategoryIconId;
  color: string;
  author: RecordAuthor | null;
}

/**
 * Vykreslí řádek pravidelné platby nebo vkladu. Klik kamkoli otevře okno
 * úpravy s akcemi Pozastavit, Obnovit a Smazat, stav říká nadpis skupiny.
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
  const nextDate = formatDateOnlyShort(item.nextDate);
  // Pozastavený plán termín nevytvoří, „Příště“ by tedy slibovalo platbu.
  const scheduleLabel =
    item.status === "ACTIVE"
      ? `Příště ${nextDate}`
      : `${item.tone === "deposit" ? "Další vklad" : "Další platba"} ${nextDate}`;

  return (
    <div className="group relative flex items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-surface-hover md:gap-4 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <AuthorBadge author={item.author}>
          <CategoryIcon icon={item.icon} color={item.color} size={40} />
        </AuthorBadge>

        {/*
         * Na mobilu název | částka a pod nimi termín přes celou šířku,
         * od tabletu je částka uprostřed výšky řádku.
         */}
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 md:gap-x-4">
          <button
            type="button"
            onClick={onEdit}
            aria-label={editLabel}
            className={cn(
              ITEM_STRETCHED_CLASS,
              TEXT.item,
              "block max-w-full wrap-break-word text-left text-foreground",
            )}
          >
            {item.label}
          </button>

          <p
            className={cn(
              TEXT.heading,
              "whitespace-nowrap text-right md:col-start-2 md:row-span-2 md:row-start-1",
              AMOUNT_TONE_CLASS[item.tone === "expense" ? "expense" : "income"],
            )}
          >
            {formatSignedCurrency(
              item.tone === "expense" ? -item.amount : item.amount,
            )}
          </p>

          <p
            className={cn(
              TEXT.text,
              "col-span-2 mt-0.5 text-foreground-muted md:col-span-1",
            )}
          >
            {[
              scheduleLabel,
              RECURRENCE_FREQUENCY_ADVERBS[item.frequency],
              item.endsAt && `do ${formatDateOnlyShort(item.endsAt)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}
