"use client";

import React, { useState, useEffect, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { RecurringTransaction, RecurrenceFrequency, CategorySelectOption } from "../types";
import { createRecurringTransaction, updateRecurringTransaction } from "../actions";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function RecurringModal({ 
  isOpen, 
  onClose, 
  item,
  walletId,
  categories
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  item?: RecurringTransaction | null;
  walletId: string;
  categories: CategorySelectOption[];
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("monthly");
  const [categoryId, setCategoryId] = useState("");
  const [nextDate, setNextDate] = useState("");
  
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (item && isOpen) {
      setLabel(item.label);
      setAmount(Math.abs(item.amount).toString());
      setType(item.type);
      setFrequency(item.frequency);
      setCategoryId(item.categoryId);
      setNextDate(item.nextDate.split('T')[0]); // YYYY-MM-DD
    } else if (isOpen) {
      setLabel("");
      setAmount("");
      setType("expense");
      setFrequency("monthly");
      setCategoryId(categories.length > 0 ? categories[0].id : "");
      setNextDate(new Date().toISOString().split('T')[0]);
    }
  }, [item, isOpen, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    
    if (!label.trim() || !numAmount || numAmount <= 0 || !categoryId || !nextDate) {
      alert("Vyplňte prosím všechna povinná pole platnou hodnotou.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          name: label,
          amount: numAmount,
          type,
          frequency,
          categoryId,
          nextDate: new Date(nextDate),
        };

        if (item) {
          await updateRecurringTransaction(walletId, item.id, payload);
        } else {
          await createRecurringTransaction(walletId, payload);
        }
        onClose();
      } catch (error) {
        alert("Při ukládání došlo k chybě.");
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-8 mx-auto w-full max-w-lg">
        <h2 className="text-2xl font-black text-foreground text-center">
          {item ? "Upravit platbu" : "Nová pravidelná platba"}
        </h2>

        {/* Přepínač typu */}
        <div className="flex p-1 bg-primary rounded-2xl">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                "flex-1 py-2.5 text-sm font-black rounded-xl transition-all",
                type === t ? "bg-surface text-foreground shadow-sm" : "text-foreground-muted"
              )}
            >
              {t === "expense" ? "Výdaj" : "Příjem"}
            </button>
          ))}
        </div>

        <Field label="Název" htmlFor="r-label">
          <input id="r-label" value={label} onChange={e => setLabel(e.target.value)} required className="bg-transparent font-bold outline-none w-full" placeholder="Např. Nájem, Netflix..." />
        </Field>

        <Field label="Částka" htmlFor="r-amount">
          <span className="text-xl font-black text-foreground-muted mr-3">Kč</span>
          <input id="r-amount" type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required className="bg-transparent font-bold outline-none text-right w-full text-xl" placeholder="0" />
        </Field>

        <Field label="Kategorie" htmlFor="r-category">
          <select 
            id="r-category" 
            value={categoryId} 
            onChange={e => setCategoryId(e.target.value)}
            required
            className="w-full bg-transparent font-bold outline-none appearance-none"
          >
            <option value="" disabled>Vyberte kategorii</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <ChevronDown size={20} className="pointer-events-none absolute right-4 text-foreground-muted" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Opakování" htmlFor="r-freq">
            <select 
              id="r-freq" 
              value={frequency} 
              onChange={e => setFrequency(e.target.value as RecurrenceFrequency)}
              className="w-full bg-transparent font-bold outline-none appearance-none"
            >
              <option value="daily">Denně</option>
              <option value="weekly">Týdně</option>
              <option value="monthly">Měsíčně</option>
              <option value="yearly">Ročně</option>
            </select>
            <ChevronDown size={20} className="pointer-events-none absolute right-4 text-foreground-muted" />
          </Field>

          <Field label="Příští platba" htmlFor="r-date">
            <input 
              id="r-date" 
              type="date" 
              value={nextDate} 
              onChange={e => setNextDate(e.target.value)}
              required
              className="w-full bg-transparent font-bold outline-none" 
            />
          </Field>
        </div>

        <Button variant="primary" type="submit" disabled={isPending} className="h-16 text-lg mt-2">
          {isPending ? "Ukládám..." : "Uložit platbu"}
        </Button>
      </form>
    </Modal>
  );
}