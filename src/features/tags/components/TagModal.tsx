"use client";

import React, { useState, useEffect, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Tag } from "../types";
import { cn } from "@/lib/utils";
import { createTag, updateTag, deleteTag } from "../actions";

const TAG_COLORS = [
  "#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#06B6D4"
];

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  tag?: Tag | null;
  walletId: string;
}

export default function TagModal({ isOpen, onClose, tag, walletId }: TagModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(TAG_COLORS[3]); // Výchozí modrá
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (tag && isOpen) {
      setName(tag.name);
      setColor(tag.color || TAG_COLORS[3]);
    } else if (isOpen) {
      setName("");
      setColor(TAG_COLORS[3]);
    }
  }, [tag, isOpen]);

  const isEditing = !!tag;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      try {
        if (isEditing && tag) {
          await updateTag(walletId, tag.id, { name, color });
        } else {
          await createTag(walletId, { name, color });
        }
        onClose();
      } catch (error) {
        alert("Při ukládání došlo k chybě.");
      }
    });
  };

  const handleDelete = () => {
    if (!tag) return;
    
    // U štítků je vazba M:N (více ku více), smazání štítku nesmaže transakci, jen se od ní štítek odpojí
    if (confirm(`Opravdu chcete smazat štítek "${tag.name}"? Odstraní se tím ze všech přiřazených transakcí.`)) {
      startTransition(async () => {
        try {
          await deleteTag(walletId, tag.id);
          onClose();
        } catch (error) {
          alert("Při mazání došlo k chybě.");
        }
      });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-8 w-full max-w-sm mx-auto">
        <h2 className="text-2xl font-black text-foreground text-center">
          {isEditing ? "Upravit štítek" : "Nový štítek"}
        </h2>

        <Field label="Název štítku" htmlFor="tag-name">
          <input
            id="tag-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full bg-transparent font-bold text-foreground outline-none"
            placeholder="Např. Dovolená, Vedlejšák..."
          />
        </Field>

        <div className="space-y-3">
          <span className="text-sm font-extrabold text-foreground-muted">Barva štítku</span>
          
          {/* Rychlý výběr barvy */}
          <div className="flex gap-3 flex-wrap mb-2">
            {TAG_COLORS.map(c => (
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

          {/* Vlastní barva z původního návrhu */}
          <div className="flex items-center gap-4 w-full bg-surface-hover/50 p-2 rounded-xl">
            <input
              id="tag-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-8 w-16 cursor-pointer rounded-lg border-none bg-transparent"
            />
            <span className="font-mono text-sm text-foreground-muted">Vlastní barva ({color.toUpperCase()})</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-4">
          <Button variant="primary" type="submit" disabled={isPending || !name.trim()} className="h-16">
            {isPending ? "Ukládám..." : (isEditing ? "Uložit změny" : "Vytvořit štítek")}
          </Button>

          {isEditing && (
            <Button variant="secondary" type="button" onClick={handleDelete} disabled={isPending} className="text-error hover:bg-error/10 border-transparent">
              {isPending ? "Mažu..." : "Smazat štítek"}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}