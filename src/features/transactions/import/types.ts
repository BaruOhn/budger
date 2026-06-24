// src/features/transactions/import/types.ts

import type { Prisma } from "@prisma/client";
import type { ImportBankId } from "../constants";

export type ImportTransactionType = "income" | "expense";

export interface ParsedImportTransaction {
  date: Date;
  amount: number;
  type: ImportTransactionType;
  note?: string;
  counterparty?: string;
  variableSymbol?: string;
  rawData?: Prisma.InputJsonObject;
}

export interface BankParser {
  bankId: ImportBankId;
  parse: (input: string) => ParsedImportTransaction[];
}