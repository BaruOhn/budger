import type { TransactionType } from "@/lib/transaction-type";

/** Prázdný výběr kategorií – stejná věta ve všech oknech i v importu. */
export function getNoCategoryMessage(type: TransactionType): string {
  return type === "expense"
    ? "Pro výdaje zatím nemáš žádnou kategorii."
    : "Pro příjmy zatím nemáš žádnou kategorii.";
}
