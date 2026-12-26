/*
 * Podle těchto faktů vybíráme tipy: které funkce peněženka už používá
 * a údaje pro tipy na míru. Jsou to jen souhrny, žádné jednotlivé
 * transakce.
 */
export interface WalletTipFacts {
  // Bez nastaveného AI tip na asistenta neukážeme.
  assistantEnabled: boolean;

  // Pravidelný příjem nebo výdaj, pravidelný vklad do spoření sem nepatří.
  hasRecurringPayment: boolean;
  hasImport: boolean;
  hasTaggedTransaction: boolean;
  hasSavingsGoal: boolean;
  hasRecurringDeposit: boolean;

  // Peněženku sdílí i někdo další; bez něj je uživatel jejím vlastníkem.
  hasOtherMember: boolean;

  // Rozpočet v aktuálním kalendářním měsíci, ne ve vybraném na Přehledu.
  hasBudgetThisMonth: boolean;
  hasBudgetPreviousMonth: boolean;

  // Průměrný měsíční příjem za poslední ukončené měsíce, `null`, když ho neznáme.
  averageMonthlyIncome: number | null;

  // Peníze ve všech cílech, vklady minus výběry.
  savingsTotal: number;

  // Rozpočet minulého měsíce pro gratulaci, stejný jako tehdy na Přehledu.
  previousBudget: {
    name: string;
    totalAmount: number;
    spentAmount: number;
  } | null;

  // Po prvním vkladu v aktuálním měsíci gratulace zmizí.
  hasDepositThisMonth: boolean;

  // Tip na porovnání let ukážeme s daty staršími než rok, dokud uživatel roky neporovnal.
  hasDataOlderThanYear: boolean;
  hasComparedYears: boolean;
}
