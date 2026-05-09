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
  nextDate: string; 
}

export interface CategorySelectOption {
  id: string;
  name: string;
}

export interface RecurringPageData {
  items: RecurringTransaction[];
  categories: CategorySelectOption[];
}