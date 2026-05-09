"use client";

import { useState } from "react";
import CategoryRow from "./CategoryRow";
import CategoryModal from "./CategoryModal";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { CategoriesPageData, Category } from "../types";

const CATEGORY_ACTIONS = [
  { id: "add-cat", label: "Nová kategorie", icon: "plus" as const }
];

export default function CategoriesInteractivity({ 
  data, 
  walletId 
}: { 
  data: CategoriesPageData; 
  walletId: string;
}) {
  const [modalState, setModalState] = useState<{ isOpen: boolean; category: Category | null }>({
    isOpen: false,
    category: null
  });

  const openAddModal = () => setModalState({ isOpen: true, category: null });
  const openEditModal = (category: Category) => setModalState({ isOpen: true, category });
  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  return (
    <div className="flex flex-col gap-8 pb-24">
      {/* Sekce Výdaje */}
      <section>
        <div className="bg-background px-4 py-3 md:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
            Výdaje
          </p>
        </div>
        <div className="bg-surface rounded-l-4xl overflow-hidden shadow-sm">
          <div className="divide-y divide-border/30">
            {data.expense.length === 0 ? (
              <p className="p-6 text-center text-sm font-medium text-foreground-muted">Zatím žádné kategorie výdajů.</p>
            ) : (
              data.expense.map(cat => (
                <CategoryRow key={cat.id} category={cat} onEdit={openEditModal} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* Sekce Příjmy */}
      <section>
        <div className="bg-background px-4 py-3 md:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
            Příjmy
          </p>
        </div>
        <div className="bg-surface rounded-l-4xl overflow-hidden shadow-sm">
          <div className="divide-y divide-border/30">
            {data.income.length === 0 ? (
              <p className="p-6 text-center text-sm font-medium text-foreground-muted">Zatím žádné kategorie příjmů.</p>
            ) : (
              data.income.map(cat => (
                <CategoryRow key={cat.id} category={cat} onEdit={openEditModal} />
              ))
            )}
          </div>
        </div>
      </section>

      <FloatingActionButton 
        actions={CATEGORY_ACTIONS} 
        onAction={(id) => id === "add-cat" && openAddModal()} 
      />

      <CategoryModal 
        isOpen={modalState.isOpen} 
        category={modalState.category}
        onClose={closeModal} 
        walletId={walletId}
      />
    </div>
  );
}