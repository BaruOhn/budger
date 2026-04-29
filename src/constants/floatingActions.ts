import { FloatingActionItem } from "@/shared/lib/floatingAction";

export const transactionFloatingActions: FloatingActionItem[] = [
  {
    id: "manual-transaction",
    label: "Přidat transakci manuálně",
    icon: "edit",
  },
  {
    id: "upload-transactions",
    label: "Nahrát soubor transakcí",
    icon: "upload",
    href: "/import",
  },
];

export const budgetFloatingActions: FloatingActionItem[] = [
  {
    id: "create-budget",
    label: "Vytvořit nový rozpočet",
    icon: "target",
  },
];

export const savingsFloatingActions: FloatingActionItem[] = [
  {
    id: "create-saving-goal",
    label: "Vytvořit nový cíl spoření",
    icon: "plus",
  },
];