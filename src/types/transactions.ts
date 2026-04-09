export type TransactionType = "income" | "expense";

export type TransactionIconKey =
  | "food"
  | "activity"
  | "salary"
  | "housing"
  | "transport"
  | "shopping"
  | "health"
  | "other";

export interface TransactionItem {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  icon: TransactionIconKey;
}

export interface TransactionGroup {
  id: string;
  dateLabel: string;
  items: TransactionItem[];
}

export interface TransactionSummaryData {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  periodLabel: string;
}

export interface TransactionSelectOption {
  value: string;
  label: string;
}

export interface TransactionTagOption {
  id: string;
  label: string;
}

export interface AddTransactionFormOptions {
  categories: TransactionSelectOption[];
  repeats: TransactionSelectOption[];
  tags: TransactionTagOption[];
}

export interface TransactionsPageData {
  summary: TransactionSummaryData;
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
}