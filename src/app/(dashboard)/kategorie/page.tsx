"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import CategoryRow from "@/features/categories/components/CategoryRow";
import CategoryModal from "@/features/categories/components/CategoryModal";
import { categoriesData as data } from "@/features/categories/data";
import { Category } from "@/features/categories/types";

const CATEGORY_ACTIONS = [
  { id: "add-cat", label: "Nová kategorie", icon: "plus" as const }
];

export default function CategoriesPage() {
  const [modalState, setModalState] = useState<{ isOpen: boolean; category: Category | null }>({
    isOpen: false,
    category: null
  });

  const openAddModal = () => setModalState({ isOpen: true, category: null });
  const openEditModal = (category: Category) => setModalState({ isOpen: true, category });
  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader 
        label="Organizace" 
        title="Moje kategorie" 
      />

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
              {data.expense.map(cat => (
                <CategoryRow 
                  key={cat.id} 
                  category={cat} 
                  onEdit={openEditModal}
                />
              ))}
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
              {data.income.map(cat => (
                <CategoryRow 
                  key={cat.id} 
                  category={cat} 
                  onEdit={openEditModal}
                />
              ))}
            </div>
          </div>
        </section>
      </div>

      <FloatingActionButton 
        actions={CATEGORY_ACTIONS} 
        onAction={(id) => id === "add-cat" && openAddModal()} 
      />

      <CategoryModal 
        isOpen={modalState.isOpen} 
        category={modalState.category}
        onClose={closeModal} 
      />
    </div>
  );
}