import type { YearTotals } from "@/features/history/year-summary";
import type { MonthTotals } from "@/lib/month-totals";

type AssistantMessageRole = "user" | "assistant";

export interface AssistantChatMessage {
  id?: string;
  role: AssistantMessageRole;
  content: string;
  createdAt?: string;
}

// Zpráva ve formátu rozhraní Chat Completions, jak ji dostává model.
export interface AssistantModelMessage {
  role: "system" | AssistantMessageRole;
  content: string;
}

export interface AssistantConversationListItem {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview?: string;
}

export interface AssistantConversationDetail {
  id: string;
  title: string;
  messages: AssistantChatMessage[];
}

/*
 * Kontext peněženky pro model obsahuje jen souhrny: součty, počty
 * a průměry, žádné jednotlivé transakce, interní ID ani barvy. Každý
 * znak stojí tokeny a zbytečná data nemají opouštět aplikaci. Volný text
 * uživatele jde k modelu jen jako popisek skupiny výdajů se stejnou
 * poznámkou.
 */

export interface AssistantCategoryTotal {
  categoryName: string;
  amount: number;
  transactionCount: number;
}

// Příjmy a výdaje podle kategorií za jedno období.
export interface AssistantCategoryBreakdown {
  expenses: AssistantCategoryTotal[];
  income: AssistantCategoryTotal[];
}

export interface AssistantTagTotal {
  tagName: string;
  expenses: number;
  income: number;
  transactionCount: number;
}

// Výdaje se stejnou poznámkou za rok, např. „Netflix – 12×“.
export interface AssistantNoteGroup {
  note: string;
  categoryName: string;
  amount: number;
  transactionCount: number;
}

export interface AssistantBudgetContext {
  name: string;
  totalAmount: number;
  spentAmount: number;
  remainingAmount: number;

  // Kolik zbývá utratit na každý zbývající den aktuálního měsíce.
  perDayRemaining: number | null;

  // Utraceno k dnešku minus plán při rovnoměrném čerpání, kladné znamená rychleji.
  aheadOfPlan: number | null;

  // Prázdné, když rozpočet sleduje všechny kategorie výdajů.
  categoryLimits: {
    categoryName: string;
    limitAmount: number;
    spentAmount: number;
  }[];
}

export interface AssistantSavingsGoalContext {
  name: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  isReached: boolean;

  // Průměrně odloženo měsíčně za poslední až 3 měsíce, stejně jako v aplikaci.
  monthlyAverage: number | null;

  // Odhad měsíce splnění ve tvaru RRRR-MM při dosavadním tempu.
  estimatedCompletionMonth: string | null;

  // Pravidelné vklady do cíle, výdaje to nejsou.
  recurringDeposits: {
    amount: number;
    frequency: string;
    monthlyAmount: number;
    status: string;
  }[];
}

export interface AssistantRecurringPayment {
  name: string;
  amount: number;
  type: string;
  frequency: string;

  // Částka přepočtená na měsíc podle frekvence.
  monthlyAmount: number;
  status: string;
  nextDate: string;
  categoryName: string;
}

export interface AssistantWalletContext {
  wallet: { name: string };
  period: {
    // Dnešek ve tvaru RRRR-MM-DD v časovém pásmu aplikace.
    today: string;
    currentMonth: string;
    currentMonthLabel: string;
    currentYear: number;

    // Uplynulé měsíce roku včetně aktuálního, pro měsíční průměr.
    monthsElapsedThisYear: number;
  };
  totals: {
    currentMonthIncome: number;
    currentMonthExpenses: number;
    currentMonthBalance: number;

    // Odloženo do spoření, vklady minus výběry. Výdaj to není.
    currentMonthSaved: number;
    currentYearIncome: number;
    currentYearExpenses: number;
    currentYearBalance: number;
    currentYearSaved: number;

    // Loni za stejné měsíce jako letos (leden až aktuální měsíc).
    previousYearSamePeriodIncome: number;
    previousYearSamePeriodExpenses: number;

    // Volné peníze peněženky za celou dobu, bez peněz ve spoření.
    walletBalance: number;
    savingsTotal: number;
  };

  // Celé roky od nejstaršího, aktuální rok jen do dneška.
  yearlyTotals: YearTotals[];

  // Posledních 12 měsíců od nejstaršího.
  monthlyHistory: MonthTotals[];
  categoriesThisMonth: AssistantCategoryBreakdown;
  categoriesPreviousMonth: AssistantCategoryBreakdown;
  categoriesThisYear: AssistantCategoryBreakdown;

  // Loni za stejné měsíce jako letos, pro srovnání s `categoriesThisYear`.
  categoriesPreviousYearSamePeriod: AssistantCategoryBreakdown;
  tagsThisMonth: AssistantTagTotal[];
  tagsThisYear: AssistantTagTotal[];

  // Výdaje roku se stejnou poznámkou, od největšího součtu.
  expenseGroupsByNoteThisYear: AssistantNoteGroup[];

  // Rozpočty aktuálního měsíce, spočítané stejně jako na stránce Rozpočty.
  budgets: AssistantBudgetContext[];
  savingsGoals: AssistantSavingsGoalContext[];

  // Aktivní a pozastavené pravidelné platby bez vkladů do spoření.
  recurringPayments: AssistantRecurringPayment[];

  // Měsíční součty aktivních pravidelných plateb a vkladů.
  recurringMonthlyTotals: {
    expenses: number;
    income: number;
    savingsDeposits: number;
  };
}
