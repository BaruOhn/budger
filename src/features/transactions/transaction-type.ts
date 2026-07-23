import type {
  TransactionType,
} from "./types";

export function parseTransactionType(
  value: string,
): TransactionType {
  if (
    value === "income" ||
    value === "expense"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný typ transakce: ${value}`,
  );
}