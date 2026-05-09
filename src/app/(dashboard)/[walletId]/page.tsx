import React from "react";
import { WalletCards } from "lucide-react";
import { MetricCard } from "@/features/dashboard/components/MetricCard";
import { InsightCard } from "@/features/dashboard/components/InsightCard";
import { ProgressCard } from "@/features/dashboard/components/ProgressCard";
import { CategoryBreakdown } from "@/features/dashboard/components/CategoryBreakdown";
import { DashboardInteractivity } from "@/features/dashboard/components/DashboardInteractivity";
import { getDashboardData } from "@/features/dashboard/queries";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";

export default async function HomePage({
  params,
}: {
  params: Promise<{ walletId: string }>; 
}) {
  const { walletId } = await params;
  
  // 1. Získáme detaily o peněžence a uživateli pro uvítací hlavičku
  const { userId, wallet } = await requireWalletAccess(walletId);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  
  // Extrahuje pouze křestní jméno (první slovo)
  const firstName = user?.name?.split(" ")[0] || "uživateli";

  // 2. Načtení dat pro samotný dashboard
  const data = await getDashboardData(walletId);
  const { overview, income, expenses, insight, budget, savings, categories, formOptions } = data;

  return (
    <div className="relative flex flex-col gap-8 animate-in fade-in duration-500 mr-4 md:mr-6 lg:mr-8 pb-12">

      <PageHeader 
        label="Přehled" 
        title={`Vítej zpět, ${firstName}!`} 
      />

      {/* Hlavní layout mřížky (původní kód beze změny) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_400px]">

        {/* Levý sloupec - Hlavní metriky a progres */}
        <div className="flex flex-col gap-6">

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <MetricCard label={overview.monthLabel} amount={overview.forecastAmount} subLabel="Bilance" icon={WalletCards} />
            <MetricCard label={income.label} amount={income.amount} tone="income" />
            <MetricCard label={expenses.label} amount={expenses.amount} tone="expense" />
          </div>

          <InsightCard data={insight} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ProgressCard data={budget} />
            <ProgressCard data={savings} />
          </div>
        </div>

        {/* Pravý sloupec - Kategorie */}
        <aside className="flex flex-col gap-6">
          <CategoryBreakdown items={categories} />
        </aside>
      </div>

      {/* Interaktivita pro přidání transakce */}
      <DashboardInteractivity walletId={walletId} formOptions={formOptions} />
    </div>
  );
}