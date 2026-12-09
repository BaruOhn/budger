import type { AssistantMonthSummary } from "./context-helpers";

type AssistantMessageRole = "user" | "assistant";

export interface AssistantChatMessage {
  id?: string;
  role: AssistantMessageRole;
  content: string;
  createdAt?: string;
}

/**
 * Zpráva ve formátu rozhraní Chat Completions, jak ji dostává model.
 */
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
 * Kontext peněženky, který dostává model. Obsahuje jen údaje potřebné
 * k odpovědi (bez interních ID a barev), protože každý znak stojí tokeny
 * a zbytečná data se nemají posílat mimo aplikaci.
 */

/*
 * Jen agregovaná data: součty, počty a průměry – žádné jednotlivé
 * transakce. Volný text uživatele jde k modelu jen jako popisek skupiny
 * výdajů se stejnou poznámkou (rozhodnuto 7. 12. 2026).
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

// Výdaje se stejnou poznámkou za rok (např. „Netflix – 12×“).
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

  // Kolik zbývá utratit na každý zbývající den měsíce (jen aktuální měsíc).
  perDayRemaining: number | null;

  // Utraceno k dnešku minus plán při rovnoměrném čerpání (kladné = rychleji).
  aheadOfPlan: number | null;

  // Prázdné = rozpočet sleduje všechny kategorie výdajů.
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

  // Průměrně odloženo měsíčně za poslední až 3 měsíce (jako v aplikaci).
  monthlyAverage: number | null;

  // Odhad měsíce splnění RRRR-MM při dosavadním tempu.
  estimatedCompletionMonth: string | null;

  // Pravidelné vklady do cíle (SAV-6), může jich být víc – nejsou to výdaje.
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
    // Dnešní datum RRRR-MM-DD (časové pásmo aplikace).
    today: string;
    currentMonth: string;
    currentMonthLabel: string;
    currentYear: number;

    // Uplynulé měsíce roku včetně aktuálního (pro měsíční průměr).
    monthsElapsedThisYear: number;
  };
  totals: {
    currentMonthIncome: number;
    currentMonthExpenses: number;
    currentMonthBalance: number;
    // Odloženo do spoření (vklady minus výběry); není to výdaj.
    currentMonthSaved: number;
    currentYearIncome: number;
    currentYearExpenses: number;
    currentYearBalance: number;
    currentYearSaved: number;
    // Volné peníze peněženky za celou dobu (bez peněz ve spoření, SAV-5).
    walletBalance: number;
    // Peníze ve všech cílech spoření dohromady.
    savingsTotal: number;
  };

  // Posledních 12 měsíců (od nejstaršího): příjmy, výdaje, bilance, spoření.
  monthlyHistory: AssistantMonthSummary[];

  categoriesThisMonth: AssistantCategoryBreakdown;
  categoriesPreviousMonth: AssistantCategoryBreakdown;
  categoriesThisYear: AssistantCategoryBreakdown;

  tagsThisMonth: AssistantTagTotal[];
  tagsThisYear: AssistantTagTotal[];

  // Výdaje roku se stejnou poznámkou, od největšího součtu.
  expenseGroupsByNoteThisYear: AssistantNoteGroup[];

  // Rozpočty aktuálního měsíce, spočítané stejně jako na stránce rozpočtů.
  budgets: AssistantBudgetContext[];
  savingsGoals: AssistantSavingsGoalContext[];

  // Aktivní a pozastavené pravidelné platby (bez vkladů do spoření).
  recurringPayments: AssistantRecurringPayment[];

  // Měsíční součty aktivních pravidelných plateb a vkladů.
  recurringMonthlyTotals: {
    expenses: number;
    income: number;
    savingsDeposits: number;
  };
}
