import { AMOUNT_TONE_CLASS } from "@/components/ui/amount-tone";
import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import TagBadge from "@/features/tags/components/TagBadge";
import type { TagOption } from "@/features/tags/types";
import { formatSignedCurrency } from "@/lib/formatters";
import type { RecordAuthor } from "@/lib/record-author";
import type { AmountTone } from "@/lib/transaction-type";
import { cn } from "@/lib/utils";

/**
 * Vykreslí řádek pohybu v Transakcích nebo v detailu cíle; klik kamkoli
 * otevře úpravu.
 *
 * Smazání je až v okně úpravy, aby se nedalo spustit omylem při
 * procházení seznamu.
 */
export default function MovementRow({
  icon,
  color,
  author,
  title,
  subtitle,
  tags = [],
  amount,
  tone,
  editLabel,
  onEdit,
}: {
  icon: CategoryIconId;
  color: string;
  author: RecordAuthor | null;
  title: string;
  subtitle: string;
  tags?: TagOption[];
  // Se znaménkem z pohledu seznamu, tedy peněženky, nebo cíle.
  amount: number;
  tone: AmountTone;
  // Popisek tlačítka úpravy pro čtečky, např. „Upravit transakci Oběd“.
  editLabel: string;
  onEdit: () => void;
}) {
  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
      <div className="grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:px-6">
        <AuthorBadge author={author}>
          <CategoryIcon icon={icon} color={color} size={40} />
        </AuthorBadge>

        <div className="min-w-0">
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
            {title}
          </button>

          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <p
              className={cn(
                TEXT.text,
                "min-w-0 wrap-break-word text-foreground-muted",
              )}
            >
              {subtitle}
            </p>

            {tags.length > 0 && (
              <ul aria-label="Štítky" className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <li key={tag.id} className="flex min-w-0">
                    <TagBadge label={tag.name} color={tag.color} size="xs" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p
          className={cn(
            TEXT.heading,
            "whitespace-nowrap text-right",
            AMOUNT_TONE_CLASS[tone],
          )}
        >
          {formatSignedCurrency(amount)}
        </p>
      </div>
    </li>
  );
}
