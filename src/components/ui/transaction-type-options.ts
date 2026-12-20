import type { TransactionType } from "@/lib/transaction-type";

import type { SegmentedOption } from "./SegmentedControl";

/*
 * Volby Výdaj / Příjem pro `SegmentedControl` ve formuláři transakce,
 * pravidelné platby a kategorie (MOD1a). Výdaj běžnou barvou, příjem
 * zeleně (rozhodnutí 19).
 */
export const TRANSACTION_TYPE_OPTIONS: readonly SegmentedOption<TransactionType>[] =
  [
    { value: "expense", label: "Výdaj" },
    { value: "income", label: "Příjem", tone: "success" },
  ];
