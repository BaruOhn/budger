import { ActionError } from "@/lib/action-result";

import type { ImportBankId } from "../../constants";
import type { BankParser } from "../types";
import { airbankParser } from "./airbank";
import { csasParser } from "./csas";
import { csobParser } from "./csob";
import { universalParser } from "./universal";

const parsers: Record<ImportBankId, BankParser> = {
  airbank: airbankParser,
  csas: csasParser,
  csob: csobParser,
  universal: universalParser,
};

export function getParser(bankId: ImportBankId): BankParser {
  const parser = parsers[bankId];

  if (!parser) {
    throw new ActionError("Nepodporovaný formát banky.");
  }

  return parser;
}
