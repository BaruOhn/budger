"use client";

import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import TagBadge from "@/features/tags/components/TagBadge";
import { formatCurrency } from "@/lib/formatters";
import { addsToWallet, isSavingsMovementType } from "@/lib/transaction-type";
import { cn } from "@/lib/utils";

import type { TransactionItem } from "../types";
import TransactionIcon from "./TransactionIcon";

/**
 * Vykreslí řádek transakce; klik kamkoli otevře úpravu.
 *
 * Smazání je až v okně úpravy, aby se nedalo spustit omylem při
 * procházení seznamu.
 */
export default function TransactionListItem({
  transaction,
  onEdit,
}: {
  transaction: TransactionItem;
  onEdit: () => void;
}) {
  // Příjem a výběr ze spoření přidávají volné peníze.
  const isIncome = addsToWallet(transaction.type);
  /*
   * Vklad a výběr nejsou výdaj ani příjem, proto mají barvu spoření;
   * znaménko dál říká, jak se mění volné peníze.
   */
  const isSavingsMovement = isSavingsMovementType(transaction.type);

  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
      <div className="grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:px-6">
        <AuthorBadge author={transaction.author}>
          <TransactionIcon
            icon={transaction.icon}
            color={transaction.categoryColor}
            size={40}
          />
        </AuthorBadge>

        <div className="min-w-0">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Upravit transakci ${transaction.title}`}
            className={cn(
              ITEM_STRETCHED_CLASS,
              TEXT.item,
              "block max-w-full wrap-break-word text-left text-foreground",
            )}
          >
            {transaction.title}
          </button>

          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <p
              className={cn(
                TEXT.text,
                "min-w-0 wrap-break-word text-foreground-muted",
              )}
            >
              {transaction.category}
            </p>

            {transaction.tags.length > 0 && (
              <ul aria-label="Štítky" className="flex flex-wrap gap-1.5">
                {transaction.tags.map((tag) => (
                  <li key={tag.id} className="flex min-w-0">
                    <TagBadge label={tag.label} color={tag.color} size="xs" />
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
            isSavingsMovement
              ? "text-info"
              : isIncome
                ? "text-success"
                : "text-foreground",
          )}
        >
          {/* Výdaj má běžnou barvu, od příjmu ho odliší znaménko. */}
          {isIncome ? "+ " : "− "}

          {formatCurrency(Math.abs(transaction.amount))}
        </p>
      </div>
    </li>
  );
}
