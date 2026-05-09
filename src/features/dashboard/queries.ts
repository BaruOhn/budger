import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { DashboardData } from "./types";
import { AddTransactionFormOptions } from "@/features/transactions/types";

export async function getDashboardData(walletId: string): Promise<DashboardData & { formOptions: AddTransactionFormOptions }> {
  await requireWalletAccess(walletId);

  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  
  const monthNames = ["Leden", "Únor", "Březen", "Duben", "Květen", "Červen", "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"];
  const monthLabel = monthNames[now.getMonth()];

  // 1. Načtení transakcí pro aktuální měsíc
  const transactions = await prisma.transaction.findMany({
    where: { walletId, date: { gte: firstDay, lte: lastDay } },
    include: { category: true }
  });

  let totalIncome = 0;
  let totalExpenses = 0;
  const categorySpent: Record<string, { name: string, spent: number }> = {};

  transactions.forEach(t => {
    if (t.type === "income") {
      totalIncome += t.amount;
    } else if (t.type === "expense") {
      totalExpenses += t.amount;
      if (!categorySpent[t.categoryId]) {
        categorySpent[t.categoryId] = { name: t.category.name, spent: 0 };
      }
      categorySpent[t.categoryId].spent += t.amount;
    }
  });

  // 2. Načtení aktivního rozpočtu pro aktuální měsíc
  const activeBudget = await prisma.budget.findFirst({
    where: { walletId, startDate: { lte: now }, endDate: { gte: now } },
    include: { categoryLimits: true }
  });

  let budgetData = { 
    title: "Měsíční rozpočet", 
    currentAmount: totalExpenses, 
    targetAmount: 0, 
    note: "Nemáte nastavený rozpočet pro tento měsíc.", 
    variant: "budget" as const 
  };

  if (activeBudget) {
    budgetData.targetAmount = activeBudget.totalAmount;
    budgetData.note = `Aktivní rozpočet: ${activeBudget.name}`;
  }

  // 3. Načtení hlavního cíle spoření (vezmeme ten s nejvyšším targetAmount nebo první)
  const mainGoal = await prisma.savingsGoal.findFirst({
    where: { walletId },
    include: { contributions: true },
    orderBy: { targetAmount: 'desc' }
  });

  let savingsData = { 
    title: "Cíle spoření", 
    currentAmount: 0, 
    targetAmount: 0, 
    note: "Zatím nemáte žádný cíl spoření.", 
    variant: "savings" as const 
  };

  if (mainGoal) {
    const savedAmount = mainGoal.contributions.reduce((sum, c) => sum + c.amount, 0);
    savingsData = {
      title: `Cíl: ${mainGoal.name}`,
      currentAmount: savedAmount,
      targetAmount: mainGoal.targetAmount,
      note: savedAmount >= mainGoal.targetAmount ? "Skvělá práce! Cíl je splněn." : "Pokračujte ve spoření, blížíte se k cíli.",
      variant: "savings" as const
    };
  }

  // 4. Výpočet breakdownu kategorií
  const categories = Object.entries(categorySpent).map(([id, data]) => {
    let limit = 0;
    if (activeBudget) {
      const catLimit = activeBudget.categoryLimits.find(c => c.categoryId === id);
      if (catLimit) limit = catLimit.amount;
    }
    
    let remaining = Math.max(limit - data.spent, 0);
    let progress = limit > 0 ? (data.spent / limit) * 100 : (data.spent > 0 ? 100 : 0);
    let status: "safe" | "warning" | "danger" | "neutral" = "neutral";
    
    if (limit > 0) {
      if (progress >= 100) status = "danger";
      else if (progress >= 80) status = "warning";
      else status = "safe";
    }

    return {
      id,
      name: data.name,
      spentAmount: data.spent,
      remainingAmount: remaining,
      progressPercent: Math.min(progress, 100),
      status
    };
  }).sort((a, b) => b.spentAmount - a.spentAmount).slice(0, 5); // Zobrazíme top 5 největších výdajů

  // 5. Načtení dat pro formulář "Přidat transakci"
  const [allCategories, allTags] = await Promise.all([
    prisma.category.findMany({ where: { walletId }, orderBy: { name: 'asc' } }),
    prisma.tag.findMany({ where: { walletId }, orderBy: { name: 'asc' } })
  ]);

  const formOptions = {
    categories: allCategories.map(c => ({ value: c.id, label: c.name })),
    repeats: [],
    tags: allTags.map(t => ({ id: t.id, label: t.name }))
  };

  return {
    overview: { monthLabel, forecastAmount: totalIncome - totalExpenses },
    income: { label: "Příjmy", amount: totalIncome, tone: "income" },
    expenses: { label: "Výdaje", amount: -totalExpenses, tone: "expense" }, // Výdaje zobrazujeme jako záporné
    insight: { 
      title: "Tip od Budgera", 
      message: "Prozatím statický tip: Nezapomínejte si pravidelně zaznamenávat své transakce pro co nejpřesnější přehled." 
    },
    budget: budgetData,
    savings: savingsData,
    categories,
    formOptions
  };
}