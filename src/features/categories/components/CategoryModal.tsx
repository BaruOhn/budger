"use client";

import { useState, useTransition, type FormEvent } from "react";

import Modal from "@/components/ui/Modal";

import { Button } from "@/components/ui/Button";

import { Field } from "@/components/ui/Field";

import { cn } from "@/lib/utils";

import { createCategory, updateCategory } from "../actions";

import { DEFAULT_COLOR, DEFAULT_COLORS } from "@/lib/defaultColors";

import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";

import type { Category, CategoryType } from "../types";

import CategoryIconPicker from "./CategoryIconPicker";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;

  category?: Category | null;

  walletId: string;
}

export default function CategoryModal({
  isOpen,
  onClose,
  onSaved,
  category,
  walletId,
}: CategoryModalProps) {
  const isEditing = category !== null && category !== undefined;

  const hasUsage = (category?.usage.total ?? 0) > 0;

  const typeIsLocked = isEditing && hasUsage;

  const [type, setType] = useState<CategoryType>(category?.type ?? "expense");

  const [name, setName] = useState(category?.name ?? "");

  const [icon, setIcon] = useState<CategoryIconId>(
    category?.icon ?? getDefaultCategoryIconId("expense"),
  );

  const [color, setColor] = useState(category?.color || DEFAULT_COLOR);

  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        if (category) {
          await updateCategory(walletId, category.id, {
            name: trimmedName,

            type,

            icon,

            color,
          });
        } else {
          await createCategory(walletId, {
            name: trimmedName,

            type,

            icon,

            color,
          });
        }

        onSaved();
      } catch (error) {
        alert(
          error instanceof Error && error.message
            ? error.message
            : "Při ukládání došlo k chybě.",
        );
      }
    });
  };

  const handleTypeChange = (nextType: CategoryType) => {
    if (typeIsLocked) {
      return;
    }

    setType(nextType);

    if (!isEditing && (icon === "other-income" || icon === "other-expense")) {
      setIcon(getDefaultCategoryIconId(nextType));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-sm flex-col gap-8"
      >
        <div className="text-center">
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {isEditing ? "Upravit kategorii" : "Nová kategorie"}
          </h2>

          {isEditing && hasUsage && (
            <p className="mt-2 text-sm font-medium text-foreground-muted">
              Název, ikona a barva se změní také v historických transakcích.
            </p>
          )}
        </div>

        <div className={cn("flex rounded-3xl", "bg-surface-subtle p-1")}>
          {(["expense", "income"] as const).map((itemType) => {
            const isActive = type === itemType;

            return (
              <button
                key={itemType}
                type="button"
                onClick={() => handleTypeChange(itemType)}
                disabled={isPending || typeIsLocked}
                title={
                  typeIsLocked
                    ? "Typ používané kategorie nelze změnit."
                    : undefined
                }
                className={cn(
                  "flex-1 rounded-3xl py-2.5",
                  "text-sm font-black",
                  "transition-[background-color,color,box-shadow]",
                  "disabled:cursor-not-allowed",

                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

                  typeIsLocked && !isActive && "opacity-50",
                )}
              >
                {itemType === "expense" ? "Výdaj" : "Příjem"}
              </button>
            );
          })}
        </div>

        {typeIsLocked && (
          <p className="-mt-5 text-xs font-medium text-foreground-muted">
            Typ kategorie už nelze změnit, protože je používaná v existujících
            záznamech.
          </p>
        )}

        <Field label="Název kategorie" htmlFor="cat-name">
          <input
            id="cat-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isPending}
            required
            className={cn(
              "w-full bg-transparent",
              "font-bold text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
              "disabled:cursor-not-allowed",
              "disabled:opacity-60",
            )}
            placeholder="Např. Fitness, Mazlíčci..."
          />
        </Field>

        <CategoryIconPicker value={icon} color={color} onChange={setIcon} />

        <fieldset className="space-y-3">
          <legend className="text-sm font-extrabold text-foreground-muted">
            Barva
          </legend>

          <div className="flex flex-wrap gap-3">
            {DEFAULT_COLORS.map((itemColor) => {
              const isSelected =
                color.toLowerCase() === itemColor.toLowerCase();

              return (
                <button
                  key={itemColor}
                  type="button"
                  onClick={() => setColor(itemColor)}
                  disabled={isPending}
                  style={{
                    backgroundColor: itemColor,
                  }}
                  aria-label={`Vybrat barvu ${itemColor}`}
                  aria-pressed={isSelected}
                  className={cn(
                    "size-9 rounded-full",
                    "transition-[transform,box-shadow,opacity]",
                    "focus-visible:outline-none",
                    "focus-visible:ring-4",
                    "focus-visible:ring-focus-ring/30",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-50",

                    isSelected
                      ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface"
                      : "opacity-70 hover:scale-110 hover:opacity-100",
                  )}
                />
              );
            })}
          </div>
        </fieldset>

        <div className="mt-4 flex flex-col gap-3">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending || !name.trim()}
            className="mt-4 h-16"
          >
            {isPending
              ? "Ukládám..."
              : isEditing
                ? "Uložit změny"
                : "Vytvořit kategorii"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
