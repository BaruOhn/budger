import { ActionError } from "@/lib/action-result";
import {
  dateOnlyToUtcDate,
  isDateOnlyString,
  type DateOnlyString,
} from "@/lib/date-only";
import {
  EARLIEST_HISTORY_DATE,
  resolveHistoryPeriod,
} from "@/lib/month-period";

/*
 * Transakce mimo podporovanou historii by se započítala do zůstatku, ale
 * žádný výběr měsíce ani Historie by ji neukázaly. Datum proto omezujeme
 * na stejné období, jaké jde v aplikaci zobrazit.
 */
export const TRANSACTION_DATE_RANGE_MESSAGE =
  "Datum musí být od 1. 1. 2000 do konce tohoto měsíce.";

export interface TransactionDateBounds {
  min: DateOnlyString;
  max: DateOnlyString;
}

/**
 * Vrátí rozsah data transakce, vkladu a výběru: celou podporovanou
 * historii až do konce aktuálního měsíce v časovém pásmu aplikace.
 */
export function getTransactionDateBounds(
  now = new Date(),
): TransactionDateBounds {
  const period = resolveHistoryPeriod(undefined, now);
  const [year, month] = period.key.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    min: EARLIEST_HISTORY_DATE,
    max: `${period.key}-${String(lastDay).padStart(2, "0")}`,
  };
}

/** Zjistí, zda datum leží v rozsahu `getTransactionDateBounds`. */
export function isTransactionDateInRange(
  value: DateOnlyString,
  now = new Date(),
): boolean {
  const { min, max } = getTransactionDateBounds(now);

  // Řetězce YYYY-MM-DD jde porovnávat přímo, řadí se jako data.
  return value >= min && value <= max;
}

/**
 * Ověří datum transakce z formuláře a převede ho na půlnoc UTC.
 *
 * @param invalidMessage hláška pro hodnotu, která není kalendářní datum.
 * @throws {ActionError} když datum není platné nebo je mimo rozsah.
 */
export function parseTransactionDate(
  value: unknown,
  invalidMessage: string,
  now = new Date(),
): Date {
  if (typeof value !== "string" || !isDateOnlyString(value)) {
    throw new ActionError(invalidMessage);
  }

  if (!isTransactionDateInRange(value, now)) {
    throw new ActionError(TRANSACTION_DATE_RANGE_MESSAGE);
  }

  return dateOnlyToUtcDate(value);
}
