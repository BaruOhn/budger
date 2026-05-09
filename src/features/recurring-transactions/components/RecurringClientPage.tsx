"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import RecurringRow from "./RecurringRow";
import RecurringModal from "./RecurringModal";
import { RecurringPageData, RecurringTransaction } from "../types";
import { Repeat, Target } from "lucide-react";
import { deleteRecurringTransaction } from "../actions";

const ACTIONS = [
  { id: "add-recurring", label: "Nová pravidelná platba", icon: "plus" as const }
];

export default function RecurringClientPage({ 
  data, 
  walletId 
}: { 
  data: RecurringPageData; 
  walletId: string;
}) {
  const [modalState, setModalState] = useState<{ isOpen: boolean; item: RecurringTransaction | null }>({
    isOpen: false,
    item: null
  });

  const openAdd = () => setModalState({ isOpen: true, item: null });
  const openEdit = (item: RecurringTransaction) => setModalState({ isOpen: true, item });
  const close = () => setModalState({ ...modalState, isOpen: false });

  const handleDelete = async (id: string) => {
    if (confirm("Opravdu chcete tuto pravidelnou platbu smazat?")) {
      try {
        await deleteRecurringTransaction(walletId, id);
      } catch (error) {
        alert("Při mazání došlo k chybě.");
      }
    }
  };

  return (
    <div className="pb-24">
      {data.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-16 text-center mt-4">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
            <Repeat size={40} />
          </div>
          <h2 className="text-2xl font-black text-foreground">Žádné pravidelné platby</h2>
          <p className="mt-2 max-w-xs font-medium text-foreground-muted">
            Přidejte si svá předplatná, nájem nebo trvalé příkazy a nechte Budgera hlídat vaše budoucí výdaje.
          </p>
        </div>
      ) : (
        <section>
          <div className="bg-background px-4 py-3 md:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
              Aktivní trvalé příkazy a vklady
            </p>
          </div>
          
          <div className="bg-surface rounded-l-4xl overflow-hidden shadow-sm">
            <div className="divide-y divide-border/30">
              {data.items.map(item => (
                <RecurringRow 
                  key={item.id} 
                  item={item} 
                  onEdit={() => openEdit(item)} 
                  onDelete={() => handleDelete(item.id)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <FloatingActionButton actions={ACTIONS} onAction={(id) => id === "add-recurring" && openAdd()} />
      
      <RecurringModal 
        isOpen={modalState.isOpen} 
        onClose={close} 
        item={modalState.item} 
        walletId={walletId}
        categories={data.categories}
      />
    </div>
  );
}