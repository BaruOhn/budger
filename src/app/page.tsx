"use client";

import React, { useState } from "react";
import { WalletCards } from "lucide-react";
import { MetricCard } from "@/features/dashboard/components/MetricCard";
import { InsightCard } from "@/features/dashboard/components/InsightCard";
import { ProgressCard } from "@/features/dashboard/components/ProgressCard";
import { CategoryBreakdown } from "@/features/dashboard/components/CategoryBreakdown";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import AddTransactionModal from "@/features/transactions/components/AddTransactionModal";
import { dashboardData as data } from "@/features/dashboard/data";
import { TRANSACTION_ACTIONS } from "@/features/transactions/constants";

export default function HomePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { overview, income, expenses, insight, budget, savings, categories } = data;

  return (
    <div className="relative flex flex-col gap-6 animate-in fade-in duration-500 mr-4 md:mr-6 lg:mr-8">

      {/* Hlavní layout mřížky */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_400px]">

        {/* Levý sloupec - Hlavní metriky a progres */}
        <div className="flex flex-col gap-6">

          {/* Horní řada karet */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <MetricCard
              label={overview.monthLabel}
              amount={overview.forecastAmount}
              subLabel="Předpověď"
              icon={WalletCards}
            />
            <MetricCard
              label={income.label}
              amount={income.amount}
              tone="income"
            />
            <MetricCard
              label={expenses.label}
              amount={expenses.amount}
              tone="expense"
            />
          </div>

          {/* Chytrý vhled */}
          <InsightCard data={insight} />

          {/* Progres karty */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ProgressCard data={{ ...budget, variant: "budget" }} />
            <ProgressCard data={{ ...savings, variant: "savings" }} />
          </div>
        </div>

        {/* Pravý sloupec - Kategorie (Sidebar stránky) */}
        <aside className="flex flex-col gap-6">
          <CategoryBreakdown items={categories} />
        </aside>
      </div>

      <FloatingActionButton
        actions={TRANSACTION_ACTIONS}
        onAction={(id) => id === "manual" && setIsModalOpen(true)}
      />

      <AddTransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        // Na dashboardu pro jednoduchost MVP vezmeme options z dat dashboardu nebo transakcí
        options={{ categories: [], repeats: [], tags: [] }}
      />
    </div>
  );
}