"use client";

import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Category, CategoryType } from "../types";
import { cn } from "@/shared/lib/utils";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: Category | null; // null/undefined = vytvoření, objekt = editace
}

export default function CategoryModal({ isOpen, onClose, category }: CategoryModalProps) {
  const [type, setType] = useState<CategoryType>("expense");
  const [name, setName] = useState("");

  // Když se otevře modál pro editaci, předvyplníme data
  useEffect(() => {
    if (category) {
      setType(category.type);
      setName(category.name);
    } else {
      setType("expense");
      setName("");
    }
  }, [category, isOpen]);

  const isEditing = !!category;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form className="flex flex-col gap-8">
        <h2 className="text-2xl font-black text-foreground text-center">
          {isEditing ? "Upravit kategorii" : "Nová kategorie"}
        </h2>

        {/* Přepínač typu - v editaci ho můžeme nechat zamknutý nebo povolit */}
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

        <Field label="Název kategorie" htmlFor="cat-name">
          <input
            id="cat-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent font-bold text-foreground outline-none"
            placeholder="Např. Fitness, Mazlíčci..."
          />
        </Field>

        <Field label="Ikona (výběr)" htmlFor="cat-icon">
           <select className="w-full bg-transparent font-bold text-foreground outline-none appearance-none">
             <option value="food">Jídlo</option>
             <option value="transport">Doprava</option>
             <option value="activity">Zábava</option>
             <option value="shopping">Nákupy</option>
           </select>
        </Field>

        <Button variant="primary" type="submit" className="h-16">
          {isEditing ? "Uložit změny" : "Vytvořit kategorii"}
        </Button>
      </form>
    </Modal>
  );
}