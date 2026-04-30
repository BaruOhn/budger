export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

export interface RecurringTransaction {
  id: string;
  label: string;
  amount: number;
  type: "income" | "expense";
  frequency: RecurrenceFrequency;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  nextDate: string; // ISO string pro příští datum platby
}

export interface RecurringPageData {
  items: RecurringTransaction[];
}