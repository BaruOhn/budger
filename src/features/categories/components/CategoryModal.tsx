"use client";

import React, {
  useEffect,
  useState,
  useTransition,
} from "react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import {
  Category,
  CategoryType,
} from "../types";

import { cn } from "@/lib/utils";

import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "../actions";
import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";
import CategoryIconPicker from "./CategoryIconPicker";

/*
 * These are persistent category colors rather than semantic UI tokens.
 * The palette is aligned with the application's chart/data palette.
 */
const CATEGORY_COLORS = [
  "#D26075",
  "#FA80A3",
  "#FF8B94",
  "#FFAAA5",
  "#FFD3B6",
  "#77BFA3",
  "#6965A8",
  "#769EDB",
  "#A7D977",
  "#FCB965",
];

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: Category | null;
  walletId: string;
}

export default function CategoryModal({
  isOpen,
  onClose,
  category,
  walletId,
}: CategoryModalProps) {
  const [type, setType] =
    useState<CategoryType>("expense");

  const [name, setName] =
    useState("");

  const [icon, setIcon] =
    useState<CategoryIconId>(
      getDefaultCategoryIconId(
        "expense",
      ),
    );

  const [color, setColor] =
    useState(CATEGORY_COLORS[0]);

  const [isPending, startTransition] =
    useTransition();

  const isEditing = Boolean(category);

  useEffect(() => {
    if (category && isOpen) {
      setType(category.type);
      setName(category.name);
      setIcon(category.icon);

      setColor(
        category.color ||
        CATEGORY_COLORS[0],
      );

      return;
    }

    if (isOpen) {
      setType("expense");
      setName("");

      setIcon(
        getDefaultCategoryIconId(
          "expense",
        ),
      );

      setColor(CATEGORY_COLORS[0]);
    }
  }, [category, isOpen]);

  const handleSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        if (
          isEditing &&
          category
        ) {
          await updateCategory(
            walletId,
            category.id,
            {
              name: trimmedName,
              type,
              icon,
              color,
            },
          );
        } else {
          await createCategory(
            walletId,
            {
              name: trimmedName,
              type,
              icon,
              color,
            },
          );
        }

        onClose();
      } catch {
        alert(
          "Při ukládání došlo k chybě.",
        );
      }
    });
  };

  const handleTypeChange = (
    nextType: CategoryType,
  ) => {
    setType(nextType);

    if (
      !isEditing &&
      (icon === "other-income" ||
        icon === "other-expense")
    ) {
      setIcon(
        getDefaultCategoryIconId(
          nextType,
        ),
      );
    }
  };

  const handleDelete = () => {
    if (!category) {
      return;
    }

    const confirmed = confirm(
      `Opravdu chcete smazat kategorii "${category.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteCategory(
          walletId,
          category.id,
        );

        onClose();
      } catch {
        alert(
          "Kategorii nelze smazat, pravděpodobně obsahuje transakce.",
        );
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-sm flex-col gap-8"
      >
        <h2 className="text-center text-2xl font-black tracking-tight text-foreground">
          {isEditing
            ? "Upravit kategorii"
            : "Nová kategorie"}
        </h2>

        {/* Typ kategorie */}
        <div
          className={cn(
            "flex rounded-3xl",
            "bg-surface-subtle p-1",
          )}
        >
          {(
            [
              "expense",
              "income",
            ] as const
          ).map((itemType) => {
            const isActive =
              type === itemType;

            return (
              <button
                key={itemType}
                type="button"
                onClick={() =>
                  handleTypeChange(itemType)
                }
                className={cn(
                  "flex-1 rounded-3xl py-2.5",
                  "text-sm font-black",
                  "transition-[background-color,color,box-shadow]",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground-muted hover:bg-surface-hover hover:text-foreground",
                )}
              >
                {itemType === "expense"
                  ? "Výdaj"
                  : "Příjem"}
              </button>
            );
          })}
        </div>

        <Field
          label="Název kategorie"
          htmlFor="cat-name"
        >
          <input
            id="cat-name"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            required
            className={cn(
              "w-full bg-transparent",
              "font-bold text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
            )}
            placeholder="Např. Fitness, Mazlíčci..."
          />
        </Field>

        <CategoryIconPicker
          value={icon}
          color={color}
          onChange={setIcon}
        />

        {/* Barva */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-extrabold text-foreground-muted">
            Barva
          </legend>

          <div className="flex flex-wrap gap-3">
            {CATEGORY_COLORS.map(
              (itemColor) => {
                const isSelected =
                  color.toLowerCase() ===
                  itemColor.toLowerCase();

                return (
                  <button
                    key={itemColor}
                    type="button"
                    onClick={() =>
                      setColor(itemColor)
                    }
                    style={{
                      backgroundColor:
                        itemColor,
                    }}
                    aria-label={`Vybrat barvu ${itemColor}`}
                    aria-pressed={
                      isSelected
                    }
                    className={cn(
                      "size-9 rounded-full",
                      "transition-[transform,box-shadow,opacity]",
                      "focus-visible:outline-none",
                      "focus-visible:ring-4",
                      "focus-visible:ring-focus-ring/30",
                      isSelected
                        ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface"
                        : "opacity-70 hover:scale-110 hover:opacity-100",
                    )}
                  />
                );
              },
            )}
          </div>
        </fieldset>

        <div className="mt-4 flex flex-col gap-3">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={
              isPending ||
              !name.trim()
            }
            className="h-16"
          >
            {isPending
              ? "Ukládám..."
              : isEditing
                ? "Uložit změny"
                : "Vytvořit kategorii"}
          </Button>

          {isEditing && (
            <Button
              variant="danger"
              type="button"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending
                ? "Mažu..."
                : "Smazat kategorii"}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}