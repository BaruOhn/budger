/*
 * Fakta o peněžence, podle kterých se vybírají tipy (NEW-1 T2):
 * které funkce už používá a údaje pro tipy na míru. Jen souhrny,
 * žádné jednotlivé transakce.
 */
export interface WalletTipFacts {
  // Asistent má nastavené AI (bez něj se tip na asistenta neukáže).
  assistantEnabled: boolean;

  // Pravidelná platba (příjem nebo výdaj, ne vklad do spoření).
  hasRecurringPayment: boolean;
  hasImport: boolean;
  hasTaggedTransaction: boolean;
  hasSavingsGoal: boolean;
  hasRecurringDeposit: boolean;

  // Rozpočet v aktuálním kalendářním měsíci (ne ve vybraném na Přehledu).
  hasBudgetThisMonth: boolean;
  hasBudgetPreviousMonth: boolean;

  // Průměrný měsíční příjem za poslední ukončené měsíce; null = nevíme.
  averageMonthlyIncome: number | null;

  // Peníze ve všech cílech spoření (vklady − výběry).
  savingsTotal: number;
}
