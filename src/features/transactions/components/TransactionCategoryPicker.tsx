// src/features/transactions/components/TransactionCategoryPicker.tsx

"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import type { TransactionCategoryOption } from "../types";

interface TransactionCategoryPickerProps {
  id: string;
  value: string;
  options: TransactionCategoryOption[];
  onChange: (categoryId: string) => void;
}

export default function TransactionCategoryPicker({
  id,
  value,
  options,
  onChange,
}: TransactionCategoryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  const listboxId = useId();

  const selectedCategory = options.find((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;

      if (!rootRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        disabled={options.length === 0}
        onClick={() => setIsOpen((current) => !current)}
        className="
          flex min-h-12 w-full
          items-center gap-3
          bg-transparent
          pr-1 text-left
          font-bold
          text-foreground
          outline-none
          disabled:cursor-not-allowed
          disabled:text-foreground-disabled
        "
      >
        {selectedCategory ? (
          <>
            <CategoryIcon
              icon={selectedCategory.icon}
              color={selectedCategory.color}
              size={32}
            />

            <div className="min-w-0 flex-1">
              <span className="block truncate">{selectedCategory.label}</span>

              {selectedCategory.archived && (
                <span
                  className="
        mt-1 inline-flex
        rounded-full
        bg-surface-active
        px-2 py-0.5
        text-[10px] font-black
        uppercase tracking-wider
        text-foreground-muted
      "
                >
                  Archivováno
                </span>
              )}
            </div>
          </>
        ) : (
          <span className="min-w-0 flex-1 text-foreground-muted">
            {options.length > 0
              ? "Vybrat kategorii"
              : "Žádné dostupné kategorie"}
          </span>
        )}

        <ChevronDown
          size={20}
          aria-hidden
          className={cn(
            "shrink-0 text-foreground-muted transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Kategorie transakce"
          className="
            absolute left-0 right-0
            top-[calc(100%+0.75rem)]
            z-50
            max-h-72
            overflow-y-auto
            rounded-3xl
            border border-border
            bg-surface
            p-2
            shadow-xl
          "
        >
          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.archived}
                onClick={() => {
                  onChange(option.value);

                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3",
                  "rounded-2xl px-3 py-2.5",
                  "text-left",
                  "transition-colors",
                  "hover:bg-surface-hover",
                  "focus-visible:outline-none",
                  "focus-visible:ring-2",
                  "focus-visible:ring-focus-ring",
                  "disabled:cursor-not-allowed",
                  "disabled:opacity-70",
                  isSelected && "bg-primary-subtle",
                )}
              >
                <CategoryIcon
                  icon={option.icon}
                  color={option.color}
                  size={32}
                />

                <div className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-foreground">
                    {option.label}
                  </span>

                  {option.archived && (
                    <span
                      className="
        mt-1 inline-flex
        rounded-full
        bg-surface-active
        px-2 py-0.5
        text-[10px] font-black
        uppercase tracking-wider
        text-foreground-muted
      "
                    >
                      Archivováno
                    </span>
                  )}
                </div>

                {isSelected && (
                  <Check
                    size={18}
                    aria-hidden
                    className="shrink-0 text-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
