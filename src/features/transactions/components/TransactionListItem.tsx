"use client";

import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import { formatCurrency } from "@/lib/formatters";
import { addsToWallet, isSavingsMovementType } from "@/lib/transaction-type";
import { cn } from "@/lib/utils";

import { TransactionItem } from "../types";
import TransactionIcon from "./TransactionIcon";

/**
 * Řádek transakce (rozhodnutí 27, AK2): klik kamkoli na řádek otevře
 * úpravu (u vkladu a výběru okno pohybu spoření); Smazat je v okně
 * úpravy. Řádek nemá vlastní ikony akcí – stejně na všech zařízeních.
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
   * Vklad a výběr nejsou výdaj ani příjem (SAV-4): částka je v barvě
   * spoření, znaménko dál říká, jak se mění volné peníze.
   */
  const isSavingsMovement = isSavingsMovementType(transaction.type);

  return (
    <li className="group relative bg-surface transition-colors hover:bg-surface-hover">
      <div className="grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:px-6">
        {/* Ve sdílené peněžence mini avatar toho, kdo transakci přidal. */}
        <AuthorBadge author={transaction.author}>
          <TransactionIcon
            icon={transaction.icon}
            color={transaction.categoryColor}
            size={40}
          />
        </AuthorBadge>

        <div className="min-w-0">
          {/* Tlačítko úpravy roztažené přes celý řádek. */}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Upravit transakci ${transaction.title}`}
            className={cn(
              ITEM_STRETCHED_CLASS,
              "block max-w-full truncate text-left text-base font-extrabold text-foreground",
            )}
          >
            {transaction.title}
          </button>

          <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
            {transaction.category}
          </p>
        </div>

        <p
          className={cn(
            "whitespace-nowrap text-right text-base font-black md:text-lg",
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
