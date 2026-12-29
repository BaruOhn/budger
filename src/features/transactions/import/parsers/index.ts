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
  return parsers[bankId];
}
