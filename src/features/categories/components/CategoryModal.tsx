"use client";

import React, { useState, useEffect, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Category, CategoryType } from "../types";
import { cn } from "@/lib/utils";
import { createCategory, updateCategory, deleteCategory } from "../actions";

const CATEGORY_COLORS = [
  "#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#06B6D4"
];

const ICONS = [
  { value: "food", label: "Jídlo" },
  { value: "housing", label: "Bydlení" },
  { value: "transport", label: "Doprava" },
  { value: "activity", label: "Zábava" },
  { value: "shopping", label: "Nákupy" },
  { value: "health", label: "Zdraví" },
  { value: "salary", label: "Příjem/Výplata" },
  { value: "other", label: "Ostatní" },
];

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: Category | null;
  walletId: string;
}

export default function CategoryModal({ isOpen, onClose, category, walletId }: CategoryModalProps) {
  const [type, setType] = useState<CategoryType>("expense");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0].value);
  const [color, setColor] = useState(CATEGORY_COLORS[0]);

  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (category && isOpen) {
      setType(category.type);
      setName(category.name);
      setIcon(category.icon || ICONS[0].value);
      setColor(category.color || CATEGORY_COLORS[0]);
    } else if (isOpen) {
      setType("expense");
      setName("");
      setIcon(ICONS[0].value);
      setColor(CATEGORY_COLORS[0]);
    }
  }, [category, isOpen]);

  const isEditing = !!category;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      try {
        if (isEditing && category) {
          await updateCategory(walletId, category.id, { name, type, icon, color });
        } else {
          await createCategory(walletId, { name, type, icon, color });
        }
        onClose();
      } catch (error) {
        alert("Při ukládání došlo k chybě.");
      }
    });
  };

  const handleDelete = () => {
    if (!category) return;
    if (confirm(`Opravdu chcete smazat kategorii "${category.name}"? Pozor, pokud jsou k této kategorii připojeny transakce, smazání může selhat, pokud databáze požaduje zachování (Restrict).`)) {
      startTransition(async () => {
        try {
          await deleteCategory(walletId, category.id);
          onClose();
        } catch (error) {
          alert("Kategorii nelze smazat, pravděpodobně obsahuje transakce.");
        }
      });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-8 w-full max-w-sm mx-auto">
        <h2 className="text-2xl font-black text-foreground text-center">
          {isEditing ? "Upravit kategorii" : "Nová kategorie"}
        </h2>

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
            required
            className="w-full bg-transparent font-bold text-foreground outline-none"
            placeholder="Např. Fitness, Mazlíčci..."
          />
        </Field>

        <Field label="Ikona" htmlFor="cat-icon">
           <select 
             id="cat-icon"
             value={icon}
             onChange={(e) => setIcon(e.target.value)}
             className="w-full bg-transparent font-bold text-foreground outline-none appearance-none"
           >
             {ICONS.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
           </select>
        </Field>

        <div className="space-y-3">
          <span className="text-sm font-extrabold text-foreground-muted">Barva</span>
          <div className="flex gap-3 flex-wrap">
            {CATEGORY_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={cn(
                  "h-8 w-8 rounded-full transition-transform", 
                  color === c ? "ring-2 ring-offset-2 ring-offset-surface ring-foreground scale-110" : "opacity-70 hover:scale-110"
                )}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-4">
          <Button variant="primary" type="submit" disabled={isPending || !name.trim()} className="h-16">
            {isPending ? "Ukládám..." : (isEditing ? "Uložit změny" : "Vytvořit kategorii")}
          </Button>

          {isEditing && (
            <Button variant="secondary" type="button" onClick={handleDelete} disabled={isPending} className="text-error hover:bg-error/10 border-transparent">
              {isPending ? "Mažu..." : "Smazat kategorii"}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}