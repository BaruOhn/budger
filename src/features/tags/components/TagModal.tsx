"use client";

import React, { useMemo, useState, useTransition } from "react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { cn } from "@/lib/utils";

import { createTag, updateTag } from "../actions";

import { Tag } from "../types";
import TagBadge from "./TagBadge";

import { DEFAULT_COLOR, DEFAULT_COLORS } from "@/lib/defaultColors";

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  tag?: Tag | null;
  walletId: string;
}

export default function TagModal({
  isOpen,
  onClose,
  tag,
  walletId,
}: TagModalProps) {
  const [name, setName] = useState(() => tag?.name ?? "");

  const [color, setColor] = useState(() => tag?.color || DEFAULT_COLOR);

  const [isPending, startTransition] = useTransition();

  const isEditing = Boolean(tag);

  /*
   * Keep a previously saved custom color visible
   * even if it is not part of the preset palette.
   */
  const availableColors = useMemo(() => {
    const existsInPalette = DEFAULT_COLORS.some(
      (item) => item.toLowerCase() === color.toLowerCase(),
    );

    if (color && !existsInPalette) {
      return [color, ...DEFAULT_COLORS];
    }

    return DEFAULT_COLORS;
  }, [color]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        if (isEditing && tag) {
          await updateTag(walletId, tag.id, {
            name: trimmedName,
            color,
          });
        } else {
          await createTag(walletId, {
            name: trimmedName,
            color,
          });
        }

        onClose();
      } catch {
        alert("Při ukládání došlo k chybě.");
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-sm flex-col gap-8"
      >
        {/* Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {isEditing ? "Upravit štítek" : "Nový štítek"}
            </h2>

            <p className="mt-2 text-sm font-medium text-foreground-muted">
              Organizujte transakce pomocí vlastních barevných štítků.
            </p>
          </div>
        </div>

        <Field label="Název štítku" htmlFor="tag-name">
          <input
            id="tag-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            className="
              w-full
              bg-transparent
              font-bold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
            placeholder="Např. Dovolená, Vedlejšák..."
          />
        </Field>

        {/* Tag preview */}
        <div className="space-y-3">
          <p className="text-sm font-extrabold text-foreground-muted">Náhled</p>

          <div>
            <TagBadge
              label={name.trim() || "Název štítku"}
              color={color}
              size="md"
            />
          </div>
        </div>

        {/* Color picker */}
        <fieldset className="space-y-4">
          <legend className="text-sm font-extrabold text-foreground-muted">
            Barva štítku
          </legend>

          <div className="flex flex-wrap gap-3">
            {availableColors.map((itemColor) => {
              const isSelected =
                color.toLowerCase() === itemColor.toLowerCase();

              return (
                <button
                  key={itemColor}
                  type="button"
                  onClick={() => setColor(itemColor)}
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

                    isSelected
                      ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface"
                      : "opacity-70 hover:scale-110 hover:opacity-100",
                  )}
                />
              );
            })}
          </div>

          {/* Custom color */}
          <label
            htmlFor="tag-color"
            className="
              flex cursor-pointer
              items-center gap-4
              rounded-3xl
              bg-surface-subtle
              p-3
              transition-colors
              hover:bg-surface-hover
            "
          >
            <input
              id="tag-color"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="
                size-10
                cursor-pointer
                rounded-3xl
                border-0
                bg-transparent
                p-0
              "
            />

            <div>
              <p className="text-sm font-bold text-foreground">Vlastní barva</p>

              <p className="mt-0.5 font-mono text-xs text-foreground-muted">
                {color.toUpperCase()}
              </p>
            </div>
          </label>
        </fieldset>

        {/* Actions */}
        <div className="mt-2">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending || !name.trim()}
            className="h-16 w-full"
          >
            {isPending
              ? "Ukládám..."
              : isEditing
                ? "Uložit změny"
                : "Vytvořit štítek"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
