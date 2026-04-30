"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import RecurringRow from "@/features/recurring-transactions/components/RecurringRow";
import RecurringModal from "@/features/recurring-transactions/components/RecurringModal";
import { recurringData as data } from "@/features/recurring-transactions/data";
import { RecurringTransaction } from "@/features/recurring-transactions/types";

const ACTIONS = [
  { id: "add-recurring", label: "Nová pravidelná platba", icon: "plus" as const }
];

export default function RecurringPage() {
  const [modal, setModal] = useState<{ isOpen: boolean; item: RecurringTransaction | null }>({
    isOpen: false,
    item: null
  });

  const openAdd = () => setModal({ isOpen: true, item: null });
  const openEdit = (item: RecurringTransaction) => setModal({ isOpen: true, item });
  const close = () => setModal(prev => ({ ...prev, isOpen: false }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader label="Transakce" title="Pravidelné platby" />

      <div className="pb-24">
        <section>
          <div className="bg-background px-4 py-3 md:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
              Aktivní trvalé příkazy a vklady
            </p>
          </div>
          
          <div className="bg-surface rounded-l-4xl overflow-hidden shadow-sm">
            <div className="divide-y divide-border/30">
              {data.items.map(item => (
                <RecurringRow key={item.id} item={item} onEdit={openEdit} />
              ))}
            </div>
          </div>
        </section>
      </div>

      <FloatingActionButton actions={ACTIONS} onAction={(id) => id === "add-recurring" && openAdd()} />
      <RecurringModal isOpen={modal.isOpen} onClose={close} item={modal.item} />
    </div>
  );
}