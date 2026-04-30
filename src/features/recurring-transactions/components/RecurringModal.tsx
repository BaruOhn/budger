"use client";

import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { RecurringTransaction, RecurrenceFrequency } from "../types";

export default function RecurringModal({ 
  isOpen, 
  onClose, 
  item 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  item?: RecurringTransaction | null;
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("monthly");

  useEffect(() => {
    if (item) {
      setLabel(item.label);
      setAmount(Math.abs(item.amount).toString());
      setFrequency(item.frequency);
    } else {
      setLabel("");
      setAmount("");
      setFrequency("monthly");
    }
  }, [item, isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form className="flex flex-col gap-8">
        <h2 className="text-2xl font-black text-foreground text-center">
          {item ? "Upravit platbu" : "Nová pravidelná platba"}
        </h2>

        <Field label="Název" htmlFor="r-label">
          <input id="r-label" value={label} onChange={e => setLabel(e.target.value)} className="bg-transparent font-bold outline-none" placeholder="Např. Nájem" />
        </Field>

        <Field label="Částka" htmlFor="r-amount">
          <input id="r-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} className="bg-transparent font-bold outline-none text-right w-full" placeholder="0" />
        </Field>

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
        </Field>

        <Button variant="primary" type="submit" className="h-16 text-lg">Uložit platbu</Button>
      </form>
    </Modal>
  );
}