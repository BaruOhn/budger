"use client";

import React, { useState, useTransition, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PlusCircle } from "lucide-react";
import { createContribution, updateContribution } from "../actions";
import { SavingsContributionItem } from "../types";

export default function ContributionModal({
  isOpen,
  onClose,
  walletId,
  goalId,
  contributionToEdit
}: {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalId: string;
  contributionToEdit?: SavingsContributionItem | null;
}) {
  const [amount, setAmount] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (isOpen && contributionToEdit) {
      setAmount(contributionToEdit.amount.toString());
    } else if (isOpen) {
      setAmount("");
    }
  }, [isOpen, contributionToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = Number(amount);
    if (!amountNum || amountNum <= 0) {
      alert("Zadejte platnou částku vkladu.");
      return;
    }

    startTransition(async () => {
      try {
        if (contributionToEdit) {
           await updateContribution(walletId, contributionToEdit.id, { amount: amountNum });
        } else {
           await createContribution(walletId, goalId, { amount: amountNum });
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
            <PlusCircle size={32} />
          </div>
          <h2 className="text-2xl font-black text-foreground">
            {contributionToEdit ? "Upravit vklad" : "Nový vklad"}
          </h2>
        </div>

        <Field label="Částka" htmlFor="contrib-amount">
          <span className="text-2xl font-black text-foreground-muted mr-3">Kč</span>
          <input
            id="contrib-amount"
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            required
            className="w-full bg-transparent text-right text-2xl font-black text-foreground outline-none"
          />
        </Field>

        <div className="pt-4">
          <Button variant="primary" type="submit" disabled={isPending} className="h-16 text-lg w-full">
            {isPending ? "Ukládám..." : (contributionToEdit ? "Uložit změny" : "Přidat peníze")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}