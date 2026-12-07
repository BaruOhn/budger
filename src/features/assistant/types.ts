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

export interface AssistantCategoryExpense {
  categoryName: string;
  amount: number;
}

export interface AssistantBudgetContext {
  name: string;
  totalAmount: number;
  spentAmount: number;
  remainingAmount: number;
  categoryLimits: { categoryName: string; limitAmount: number }[];
}

interface AssistantSavingsGoalContext {
  name: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
}

export interface AssistantWalletContext {
  wallet: { name: string };
  period: { currentMonthLabel: string; currentYear: number };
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
  categoryExpensesThisMonth: AssistantCategoryExpense[];
  largestExpensesThisMonth: {
    title: string;
    amount: number;
    categoryName: string;
    date: string;
  }[];
  // Rozpočty aktuálního měsíce, spočítané stejně jako na stránce rozpočtů.
  budgets: AssistantBudgetContext[];
  savingsGoals: AssistantSavingsGoalContext[];
  // Aktivní a pozastavené pravidelné platby; ukončené se neposílají.
  recurringTransactions: {
    name: string;
    amount: number;
    type: string;
    frequency: string;
    status: string;
    nextDate: string;
    categoryName: string;
  }[];

  // Pravidelné vklady do cílů spoření (SAV-6) – nejsou to výdaje.
  recurringDeposits: {
    goalName: string;
    amount: number;
    frequency: string;
    status: string;
    nextDate: string;
  }[];
}
