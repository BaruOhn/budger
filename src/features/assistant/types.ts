// src/features/assistant/types.ts

export type AssistantMessageRole = "user" | "assistant";

export interface AssistantChatMessage {
  id?: string;
  role: AssistantMessageRole;
  content: string;
  createdAt?: string;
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

export interface AssistantCategoryExpense {
  categoryId: string;
  categoryName: string;
  amount: number;
  color: string;
}

export interface AssistantBudgetContext {
  id: string;
  name: string;
  totalAmount: number;
  spentAmount: number;
  remainingAmount: number;
  startDate: string;
  endDate: string;
  categoryLimits: {
    categoryName: string;
    limitAmount: number;
  }[];
}

export interface AssistantSavingsGoalContext {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
}

export interface AssistantWalletContext {
  wallet: {
    id: string;
    name: string;
  };
  period: {
    currentMonthLabel: string;
    currentYear: number;
  };
  totals: {
    currentMonthIncome: number;
    currentMonthExpenses: number;
    currentMonthBalance: number;
    currentYearIncome: number;
    currentYearExpenses: number;
    currentYearBalance: number;
  };
  categoryExpensesThisMonth: AssistantCategoryExpense[];
  largestExpensesThisMonth: {
    title: string;
    amount: number;
    categoryName: string;
    date: string;
  }[];
  budgets: AssistantBudgetContext[];
  savingsGoals: AssistantSavingsGoalContext[];
  recurringTransactions: {
    name: string;
    amount: number;
    type: string;
    frequency: string;
    nextDate: string;
    categoryName: string;
  }[];
}