"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";

import { Tag as TagIcon } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { cn } from "@/lib/utils";

import {
  createTag,
  deleteTag,
  updateTag,
} from "../actions";

import { Tag } from "../types";

const TAG_COLORS = [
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

const DEFAULT_TAG_COLOR = "#6965A8";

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
  const [name, setName] =
    useState("");

  const [color, setColor] =
    useState(DEFAULT_TAG_COLOR);

  const [isPending, startTransition] =
    useTransition();

  const isEditing = Boolean(tag);

  /*
   * Keep a previously saved custom color visible
   * even if it is not part of the preset palette.
   */
  const availableColors = useMemo(() => {
    const existsInPalette =
      TAG_COLORS.some(
        (item) =>
          item.toLowerCase() ===
          color.toLowerCase(),
      );

    if (
      color &&
      !existsInPalette
    ) {
      return [
        color,
        ...TAG_COLORS,
      ];
    }

    return TAG_COLORS;
  }, [color]);

  useEffect(() => {
    if (
      tag &&
      isOpen
    ) {
      setName(tag.name);

      setColor(
        tag.color ||
          DEFAULT_TAG_COLOR,
      );

      return;
    }

    if (isOpen) {
      setName("");
      setColor(
        DEFAULT_TAG_COLOR,
      );
    }
  }, [
    tag,
    isOpen,
  ]);

  const handleSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedName =
      name.trim();

    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        if (
          isEditing &&
          tag
        ) {
          await updateTag(
            walletId,
            tag.id,
            {
              name: trimmedName,
              color,
            },
          );
        } else {
          await createTag(
            walletId,
            {
              name: trimmedName,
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

  const handleDelete = () => {
    if (!tag) {
      return;
    }

    const confirmed = confirm(
      `Opravdu chcete smazat štítek "${tag.name}"? Odstraní se tím ze všech přiřazených transakcí.`,
    );

    if (!confirmed) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteTag(
          walletId,
          tag.id,
        );

        onClose();
      } catch {
        alert(
          "Při mazání došlo k chybě.",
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
        {/* Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {isEditing
                ? "Upravit štítek"
                : "Nový štítek"}
            </h2>

            <p className="mt-2 text-sm font-medium text-foreground-muted">
              Organizujte transakce pomocí
              vlastních barevných štítků.
            </p>
          </div>
        </div>

        <Field
          label="Název štítku"
          htmlFor="tag-name"
        >
          <input
            id="tag-name"
            value={name}
            onChange={(event) =>
              setName(
                event.target.value,
              )
            }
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
          <p className="text-sm font-extrabold text-foreground-muted">
            Náhled
          </p>

          <div className="rounded-3xl bg-surface-subtle p-4">
            <div
              className="
                inline-flex
                max-w-full
                items-center gap-2
                rounded-full
                border border-border
                bg-surface
                px-3 py-2
              "
            >
              <TagIcon
                size={15}
                style={{
                  color,
                }}
              />

              <span className="truncate text-sm font-black text-foreground">
                {name.trim() ||
                  "Název štítku"}
              </span>

              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    color,
                }}
              />
            </div>
          </div>
        </div>

        {/* Color picker */}
        <fieldset className="space-y-4">
          <legend className="text-sm font-extrabold text-foreground-muted">
            Barva štítku
          </legend>

          <div className="flex flex-wrap gap-3">
            {availableColors.map(
              (itemColor) => {
                const isSelected =
                  color.toLowerCase() ===
                  itemColor.toLowerCase();

                return (
                  <button
                    key={itemColor}
                    type="button"
                    onClick={() =>
                      setColor(
                        itemColor,
                      )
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
              onChange={(event) =>
                setColor(
                  event.target.value,
                )
              }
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
              <p className="text-sm font-bold text-foreground">
                Vlastní barva
              </p>

              <p className="mt-0.5 font-mono text-xs text-foreground-muted">
                {color.toUpperCase()}
              </p>
            </div>
          </label>
        </fieldset>

        {/* Actions */}
        <div className="mt-2 flex flex-col gap-3">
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
                : "Vytvořit štítek"}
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
                : "Smazat štítek"}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}