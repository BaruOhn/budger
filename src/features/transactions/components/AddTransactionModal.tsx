"use client";

import React, { useState } from "react";
import { CalendarDays, ChevronDown, Circle, CircleDot } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { AddTransactionFormOptions, TransactionType } from "../types";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
}: {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
}) {
  const [transactionType, setTransactionType] = useState<TransactionType>("income");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev => prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form className="mx-auto flex w-full max-w-lg flex-col gap-8">
        
        {/* Header formuláře */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 text-foreground">
            <CalendarDays size={24} className="text-foreground-muted" />
            <span className="text-2xl font-black">Dnes</span>
          </div>
          
          <div className="flex w-full justify-center gap-8">
            <TypeRadio label="Příjem" active={transactionType === "income"} onClick={() => setTransactionType("income")} />
            <TypeRadio label="Výdaj" active={transactionType === "expense"} onClick={() => setTransactionType("expense")} />
          </div>
        </div>

        {/* Input Částka */}
        <Field label="Částka" htmlFor="amount">
          <span className="text-3xl font-black text-foreground-muted mr-3">Kč</span>
          <input
            id="amount"
            type="number"
            placeholder="0"
            className="w-full bg-transparent text-right text-3xl font-black text-foreground outline-none placeholder:text-foreground/10"
          />
        </Field>

        {/* Select Kategorie */}
        <Field label="Kategorie" htmlFor="category">
          <select id="category" className="w-full appearance-none bg-transparent font-bold text-foreground outline-none">
            <option value="">Vybrat kategorii</option>
            {options.categories.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <ChevronDown size={20} className="pointer-events-none absolute right-4 text-foreground-muted" />
        </Field>

        {/* Štítky (Multi-select) */}
        <div className="space-y-2">
          <span className="text-sm font-extrabold text-foreground-muted">Štítky</span>
          <div className="flex flex-wrap gap-2">
            {options.tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={cn(
                  "rounded-lg px-4 py-2.5 text-sm font-bold transition-all shadow-[inset_0_0_0_1px_rgba(26,31,43,0.1)]",
                  selectedTags.includes(tag.id) 
                    ? "bg-accent text-accent-foreground" 
                    : "bg-primary text-foreground-muted hover:bg-surface-hover"
                )}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* Poznámka */}
        <Field label="Poznámka (volitelné)" htmlFor="note">
          <textarea
            id="note"
            rows={1}
            className="w-full bg-transparent py-4 font-semibold text-foreground outline-none placeholder:text-foreground/20"
          />
        </Field>

        {/* Akce */}
        <div className="pt-4">
          <Button variant="primary" type="submit" className="h-16 text-lg">
            Uložit transakci
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// Pomocná komponenta pro Radio přepínač
function TypeRadio({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 group">
      {active ? <CircleDot size={20} className="text-accent" /> : <Circle size={20} className="text-foreground-muted group-hover:text-foreground" />}
      <span className={cn("text-lg font-extrabold transition-colors", active ? "text-foreground" : "text-foreground-muted")}>
        {label}
      </span>
    </button>
  );
}