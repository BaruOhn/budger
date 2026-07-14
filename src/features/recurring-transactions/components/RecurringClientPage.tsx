"use client";

import { useState } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";

import RecurringRow from "./RecurringRow";
import RecurringModal from "./RecurringModal";

import {
  RecurringPageData,
  RecurringTransaction,
} from "../types";

import { deleteRecurringTransaction } from "../actions";

const ACTIONS = [
  {
    id: "add-recurring",
    label: "Nová pravidelná platba",
    icon: "plus" as const,
  },
];

interface ModalState {
  isOpen: boolean;
  item: RecurringTransaction | null;
}

export default function RecurringClientPage({
  data,
  walletId,
}: {
  data: RecurringPageData;
  walletId: string;
}) {
  const [modalState, setModalState] =
    useState<ModalState>({
      isOpen: false,
      item: null,
    });

  const openAdd = () => {
    setModalState({
      isOpen: true,
      item: null,
    });
  };

  const openEdit = (
    item: RecurringTransaction,
  ) => {
    setModalState({
      isOpen: true,
      item,
    });
  };

  const close = () => {
    setModalState({
      isOpen: false,
      item: null,
    });
  };

  const handleDelete = async (
    id: string,
  ) => {
    const confirmed = confirm(
      "Opravdu chcete tuto pravidelnou platbu smazat?",
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteRecurringTransaction(
        walletId,
        id,
      );
    } catch {
      alert(
        "Při mazání došlo k chybě.",
      );
    }
  };

  const hasRecurringTransactions =
    data.items.length > 0;

  return (
    <div className="pb-24">
      {hasRecurringTransactions ? (
        <section>
          <div className="px-4 py-3 md:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
              Aktivní trvalé příkazy a vklady
            </p>
          </div>

          <div
            className="
              overflow-hidden
              rounded-l-3xl
              bg-surface
            "
          >
            <div className="divide-y divide-border">
              {data.items.map((item) => (
                <RecurringRow
                  key={item.id}
                  item={item}
                  onEdit={() =>
                    openEdit(item)
                  }
                  onDelete={() =>
                    handleDelete(
                      item.id,
                    )
                  }
                />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <BudgerEmptyState
          title="Žádné pravidelné platby"
          description="Přidejte si předplatná, nájem nebo trvalé příkazy a nechte Budgera hlídat vaše budoucí výdaje."
        />
      )}

      <FloatingActionButton
        actions={ACTIONS}
        onAction={(id) => {
          if (
            id === "add-recurring"
          ) {
            openAdd();
          }
        }}
      />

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