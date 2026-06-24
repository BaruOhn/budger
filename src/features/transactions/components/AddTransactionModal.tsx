// src/features/transactions/components/AddTransactionModal.tsx
"use client";

import React, { useState, useEffect, useTransition } from "react";
import { CalendarDays, ChevronDown, Circle, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddTransactionFormOptions, TransactionType, TransactionItem } from "../types";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { createTransaction, updateTransaction } from "../actions"; 

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId, 
  transactionToEdit 
}: {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string; 
  transactionToEdit?: TransactionItem | null; 
}) {
  const [transactionType, setTransactionType] = useState<TransactionType>("expense"); 
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  
  const [isPending, startTransition] = useTransition();

  // Předvyplnění dat, pokud editujeme
  useEffect(() => {
    if (isOpen && transactionToEdit) {
      setTransactionType(transactionToEdit.type);
      setAmount(transactionToEdit.rawAmount.toString());
      setCategoryId(transactionToEdit.categoryId);
      setNote(transactionToEdit.note || "");
      setSelectedTags(transactionToEdit.tagIds);
    } else if (isOpen) {
      // Reset při otevření prázdného modálu
      setTransactionType("expense");
      setAmount("");
      setCategoryId("");
      setNote("");
      setSelectedTags([]);
    }
  }, [isOpen, transactionToEdit]);

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev => prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) return alert("Zadejte prosím platnou částku.");
    if (!categoryId) return alert("Vyberte prosím kategorii.");

    startTransition(async () => {
      try {
        const payload = {
          amount: numAmount,
          type: transactionType,
          categoryId,
          note,
          date: new Date(), // Datum zatím necháváme na "dnes"
          tagIds: selectedTags,
        };

        if (transactionToEdit) {
          await updateTransaction(walletId, transactionToEdit.id, payload);
        } else {
          await createTransaction(walletId, payload);
        }

        onClose();
      } catch (error) {
        console.error("Chyba při ukládání transakce:", error);
        alert("Při ukládání transakce došlo k chybě.");
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-lg flex-col gap-8">
        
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

        <Field label="Částka" htmlFor="amount">
          <span className="mr-3 text-3xl font-black text-foreground-muted">Kč</span>
          <input
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            type="number"
            step="0.01"
            placeholder="0"
            required
            className="w-full bg-transparent text-right text-3xl font-black text-foreground placeholder:text-foreground/10 outline-none"
          />
        </Field>

        <Field label="Kategorie" htmlFor="category">
          <select 
            id="category" 
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required 
            className="w-full appearance-none bg-transparent font-bold text-foreground outline-none"
          >
            <option value="" disabled>Vybrat kategorii</option>
            {options.categories.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <ChevronDown size={20} className="pointer-events-none absolute right-4 text-foreground-muted" />
        </Field>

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

        <Field label="Poznámka (volitelné)" htmlFor="note">
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={1}
            className="w-full bg-transparent py-4 font-semibold text-foreground placeholder:text-foreground/20 outline-none"
          />
        </Field>

        <div className="pt-4">
          <Button variant="primary" type="submit" disabled={isPending} className="h-16 w-full text-lg">
            {isPending ? "Ukládám..." : (transactionToEdit ? "Upravit transakci" : "Uložit transakci")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TypeRadio({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex items-center gap-2">
      {active ? <CircleDot size={20} className="text-accent" /> : <Circle size={20} className="text-foreground-muted group-hover:text-foreground" />}
      <span className={cn("text-lg font-extrabold transition-colors", active ? "text-foreground" : "text-foreground-muted")}>
        {label}
      </span>
    </button>
  );
}