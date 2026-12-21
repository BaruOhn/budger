import type { TransactionType } from "@/lib/transaction-type";

/**
 * Vrátí větu pro prázdný výběr kategorií, stejnou ve všech oknech
 * i v importu.
 */
export function getNoCategoryMessage(type: TransactionType): string {
  return type === "expense"
    ? "Pro výdaje zatím nemáš žádnou kategorii."
    : "Pro příjmy zatím nemáš žádnou kategorii.";
}
