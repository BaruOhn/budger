"use client";

import React, { useState, useTransition, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PiggyBank } from "lucide-react";
import { createSavingsGoal, updateSavingsGoal } from "../actions";
import { SavingsGoal } from "../types";

export default function CreateSavingsGoalModal({
  isOpen,
  onClose,
  walletId,
  goalToEdit // PŘIDÁNO
}: {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalToEdit?: SavingsGoal | null;
}) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [initialDeposit, setInitialDeposit] = useState("");
  
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (isOpen && goalToEdit) {
      setName(goalToEdit.name);
      setTargetAmount(goalToEdit.targetAmount.toString());
      setInitialDeposit(""); // Při editaci neřešíme vklad, to se dělá přes ContributionModal
    } else if (isOpen) {
      setName("");
      setTargetAmount("");
      setInitialDeposit("");
    }
  }, [isOpen, goalToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const targetAmountNum = Number(targetAmount);
    if (!name.trim() || !targetAmountNum || targetAmountNum <= 0) {
      alert("Zadejte platný název a cílovou částku.");
      return;
    }

    startTransition(async () => {
      try {
        if (goalToEdit) {
           await updateSavingsGoal(walletId, goalToEdit.id, {
             name,
             targetAmount: targetAmountNum,
           });
        } else {
           await createSavingsGoal(walletId, {
             name,
             targetAmount: targetAmountNum,
             initialDeposit: initialDeposit ? Number(initialDeposit) : undefined
           });
        }
        onClose();
      } catch (error) {
        alert("Došlo k chybě.");
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-lg flex-col gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <PiggyBank size={32} />
          </div>
          <h2 className="text-2xl font-black text-foreground">
            {goalToEdit ? "Upravit cíl spoření" : "Nový cíl spoření"}
          </h2>
        </div>

        <Field label="Název cíle" htmlFor="goal-name">
          <input
            id="goal-name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            className="w-full bg-transparent font-bold text-foreground outline-none"
          />
        </Field>

        <Field label="Cílová částka" htmlFor="target-amount">
          <span className="text-2xl font-black text-foreground-muted mr-3">Kč</span>
          <input
            id="target-amount"
            type="number"
            value={targetAmount}
            onChange={e => setTargetAmount(e.target.value)}
            required
            className="w-full bg-transparent text-right text-2xl font-black text-foreground outline-none"
          />
        </Field>

        {/* Input pro vklad zobrazíme pouze při vytváření nového cíle */}
        {!goalToEdit && (
          <Field label="Počáteční vklad (volitelné)" htmlFor="initial-deposit">
            <span className="text-xl font-black text-foreground-muted mr-3">Kč</span>
            <input
              id="initial-deposit"
              type="number"
              value={initialDeposit}
              onChange={e => setInitialDeposit(e.target.value)}
              className="w-full bg-transparent text-right text-xl font-black text-foreground outline-none"
            />
          </Field>
        )}

        <div className="pt-4">
          <Button variant="primary" type="submit" disabled={isPending} className="h-16 text-lg w-full">
            {isPending ? "Ukládám..." : (goalToEdit ? "Uložit změny" : "Vytvořit cíl")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}