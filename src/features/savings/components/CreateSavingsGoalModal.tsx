"use client";

import React, { useState } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PiggyBank } from "lucide-react";

export default function CreateSavingsGoalModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form className="mx-auto flex w-full max-w-lg flex-col gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <PiggyBank size={32} />
          </div>
          <h2 className="text-2xl font-black text-foreground">Nový cíl spoření</h2>
        </div>

        <Field label="Název cíle" htmlFor="goal-name">
          <input
            id="goal-name"
            placeholder="Např. Nové auto, Dovolená..."
            className="w-full bg-transparent font-bold text-foreground outline-none placeholder:text-foreground/20"
          />
        </Field>

        <Field label="Cílová částka" htmlFor="target-amount">
          <span className="text-2xl font-black text-foreground-muted mr-3">Kč</span>
          <input
            id="target-amount"
            type="number"
            placeholder="0"
            className="w-full bg-transparent text-right text-2xl font-black text-foreground outline-none"
          />
        </Field>

        <Field label="Počáteční vklad (volitelné)" htmlFor="initial-deposit">
          <span className="text-xl font-black text-foreground-muted mr-3">Kč</span>
          <input
            id="initial-deposit"
            type="number"
            placeholder="0"
            className="w-full bg-transparent text-right text-xl font-black text-foreground outline-none"
          />
        </Field>

        <div className="pt-4">
          <Button variant="primary" type="submit" className="h-16 text-lg">
            Vytvořit cíl
          </Button>
        </div>
      </form>
    </Modal>
  );
}