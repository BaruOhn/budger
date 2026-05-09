"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import SavingsContributionList from "./SavingsContributionList";
import SavingsSummary from "./SavingsSummary";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import ContributionModal from "./ContributionModal"; 
import { SavingsPageData, SavingsContributionItem } from "../types";
import { PiggyBank, Edit2, Trash2 } from "lucide-react";
import { deleteSavingsGoal, deleteContribution } from "../actions";

export default function SavingsClientPage({
  data,
  walletId,
}: {
  data: SavingsPageData[];
  walletId: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  // Stavy pro Cíle (Goal)
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<SavingsPageData["goal"] | null>(null);

  // Stavy pro Vklady (Contribution)
  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);
  const [contributionToEdit, setContributionToEdit] = useState<SavingsContributionItem | null>(null);

  const handleFabAction = (actionId: string) => {
    if (actionId === "create-saving-goal") {
      setGoalToEdit(null);
      setIsGoalModalOpen(true);
    } else if (actionId === "add-contribution") {
      setContributionToEdit(null);
      setIsContributionModalOpen(true);
    }
  };

  const handleNext = () => setActiveIndex((prev) => Math.min(prev + 1, data.length - 1));
  const handlePrev = () => setActiveIndex((prev) => Math.max(prev - 1, 0));

  const handleDeleteGoal = async (goalId: string) => {
    if (confirm("Opravdu chcete smazat tento cíl a všechny jeho vklady?")) {
      try {
        await deleteSavingsGoal(walletId, goalId);
        // Pokud smažeme cíl a nejsme na prvním, posuneme se zpět
        if (activeIndex > 0) setActiveIndex(activeIndex - 1);
      } catch (error) {
        alert("Došlo k chybě při mazání cíle.");
      }
    }
  };

  const handleDeleteContribution = async (contributionId: string) => {
    if (confirm("Opravdu chcete tento vklad smazat?")) {
      try {
        await deleteContribution(walletId, contributionId);
      } catch (error) {
        alert("Došlo k chybě při mazání vkladu.");
      }
    }
  };

  if (data.length === 0) {
    return (
      <>
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-16 text-center mt-4">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
              <PiggyBank size={40} />
            </div>
            <h2 className="text-2xl font-black text-foreground">Zatím nespoříte</h2>
            <p className="mt-2 max-w-xs font-medium text-foreground-muted">
              Vytvořte si svůj první spořicí cíl a začněte si odkládat peníze na své sny.
            </p>
          </div>
        </div>

        <FloatingActionButton 
          actions={[{ id: "create-saving-goal", label: "Nový cíl spoření", icon: "target" }]} 
          onAction={handleFabAction} 
        />
        <CreateSavingsGoalModal isOpen={isGoalModalOpen} onClose={() => setIsGoalModalOpen(false)} walletId={walletId} />
      </>
    );
  }

  const currentData = data[activeIndex];

  return (
    <>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        
        {/* Navigace a Akce nad grafem */}
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center gap-2">
             <button 
               onClick={() => { setGoalToEdit(currentData.goal); setIsGoalModalOpen(true); }}
               className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-foreground-muted hover:text-accent border border-border/50 shadow-sm"
               title="Upravit cíl"
             >
               <Edit2 size={16} />
             </button>
             <button 
               onClick={() => handleDeleteGoal(currentData.goal.id)}
               className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-foreground-muted hover:text-error border border-border/50 shadow-sm"
               title="Smazat cíl"
             >
               <Trash2 size={16} />
             </button>
          </div>
        </div>

        <SavingsSummary 
          goal={currentData.goal} 
          onNext={handleNext}
          onPrev={handlePrev}
          hasNext={activeIndex < data.length - 1}
          hasPrev={activeIndex > 0}
        />
        
        {currentData.groups.length > 0 ? (
          <SavingsContributionList 
            groups={currentData.groups} 
            onEditContribution={(item) => { setContributionToEdit(item); setIsContributionModalOpen(true); }}
            onDeleteContribution={handleDeleteContribution}
          />
        ) : (
          <p className="text-center font-bold text-foreground-muted mt-8">Zatím žádné vklady pro tento cíl.</p>
        )}
      </div>

      <FloatingActionButton 
        actions={[
          { id: "add-contribution", label: "Přidat vklad", icon: "plus" },
          { id: "create-saving-goal", label: "Nový cíl spoření", icon: "target" }
        ]} 
        onAction={handleFabAction} 
      />
      
      <CreateSavingsGoalModal 
        isOpen={isGoalModalOpen} 
        onClose={() => setIsGoalModalOpen(false)} 
        walletId={walletId} 
        goalToEdit={goalToEdit}
      />

      <ContributionModal 
        isOpen={isContributionModalOpen}
        onClose={() => setIsContributionModalOpen(false)}
        walletId={walletId}
        goalId={currentData.goal.id}
        contributionToEdit={contributionToEdit}
      />
    </>
  );
}