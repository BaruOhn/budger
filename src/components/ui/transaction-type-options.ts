import type { TransactionType } from "@/lib/transaction-type";

import type { SegmentedOption } from "./SegmentedControl";

// Volby Výdaj / Příjem pro formuláře transakce, pravidelné platby a kategorie.
export const TRANSACTION_TYPE_OPTIONS: readonly SegmentedOption<TransactionType>[] =
  [
    { value: "expense", label: "Výdaj" },
    { value: "income", label: "Příjem", tone: "success" },
  ];
