"use client";

import React from "react";
import {
  CalendarDays,
  ChevronDown,
  Circle,
  CircleDot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AddTransactionFormOptions,
  TransactionType,
} from "@/types/transactions";
import SecondaryButton from "../shared/buttons/SecondaryButton";

function TransactionTypeOption({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 text-base font-extrabold text-foreground transition-opacity hover:opacity-80"
      aria-pressed={checked}
    >
      {checked ? (
        <CircleDot size={18} className="text-foreground" />
      ) : (
        <Circle size={18} className="text-foreground/70" />
      )}
      <span>{label}</span>
    </button>
  );
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  if (htmlFor) {
    return (
      <label
        htmlFor={htmlFor}
        className="text-sm font-extrabold text-foreground/75"
      >
        {children}
      </label>
    );
  }

  return <p className="text-sm font-extrabold text-foreground/75">{children}</p>;
}

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
}: {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
}) {
  const [transactionType, setTransactionType] =
    React.useState<TransactionType>("income");
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [amount, setAmount] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [repeat, setRepeat] = React.useState("none");
  const [note, setNote] = React.useState("");

  React.useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleTag = (tagId: string) => {
    setSelectedTags((current) =>
      current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId]
    );
  };

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Zavřít modální okno"
        className="absolute inset-0 bg-background/70 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        className={cn(
          "absolute bg-surface shadow-2xl",
          "left-1/2 top-8 bottom-8 w-[min(680px,calc(100vw-2rem))] -translate-x-1/2 rounded-4xl",
          "max-lg:top-auto max-lg:left-0 max-lg:right-0 max-lg:bottom-0 max-lg:h-[80dvh] max-lg:w-full max-lg:translate-x-0 max-lg:rounded-t-4xl max-lg:rounded-b-none"
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-transaction-title"
      >
        <div className="flex h-full flex-col rounded-4xl p-4 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 pb-8 md:px-7 md:pb-10">
            <form className="mx-auto flex w-full max-w-130 flex-col gap-7">
              <div className="flex items-center justify-center gap-3 pt-1 text-foreground">
                <CalendarDays size={24} className="text-foreground/80" />
                <span className="text-2xl font-black">Dnes</span>
              </div>

              <div className="grid grid-cols-2 gap-4 px-2">
                <div className="flex justify-center">
                  <TransactionTypeOption
                    label="Příjem"
                    checked={transactionType === "income"}
                    onClick={() => setTransactionType("income")}
                  />
                </div>

                <div className="flex justify-center">
                  <TransactionTypeOption
                    label="Výdaj"
                    checked={transactionType === "expense"}
                    onClick={() => setTransactionType("expense")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel htmlFor="amount">Částka</FieldLabel>

                <div className="flex min-h-16 items-center justify-between rounded-sm bg-primary px-4 shadow-[inset_0_0_0_1px_rgba(26,31,43,0.18)] dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.16)]">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl font-black text-foreground/75">Kč</span>
                  </div>

                  <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
                    <input
                      id="amount"
                      inputMode="numeric"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="0"
                      className="h-16 w-full max-w-55 bg-transparent text-right text-2xl font-black text-foreground outline-none placeholder:text-foreground/20"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel htmlFor="category">Kategorie</FieldLabel>

                <div className="relative">
                  <select
                    id="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="h-16 w-full appearance-none rounded-sm bg-primary px-4 pr-14 text-base font-bold text-foreground outline-none shadow-[inset_0_0_0_1px_rgba(26,31,43,0.18)] dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.16)]"
                  >
                    <option value="">Vybrat kategorii</option>
                    {options.categories.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={24}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 -rotate-90 text-foreground/70"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel>Štítky</FieldLabel>

                <div className="flex flex-wrap gap-3">
                  {options.tags.map((tag) => {
                    const isSelected = selectedTags.includes(tag.id);

                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        className={cn(
                          "min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-foreground shadow-[inset_0_0_0_1px_rgba(26,31,43,0.18)] transition-colors dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.16)]",
                          isSelected
                            ? "bg-accent/12 text-accent shadow-[inset_0_0_0_1px_rgba(97,110,224,0.35)] dark:shadow-[inset_0_0_0_1px_rgba(145,156,248,0.4)]"
                            : "hover:bg-primary"
                        )}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel htmlFor="repeat">Opakování</FieldLabel>

                <div className="relative">
                  <select
                    id="repeat"
                    value={repeat}
                    onChange={(event) => setRepeat(event.target.value)}
                    className="h-16 w-full appearance-none rounded-sm bg-primary px-4 pr-14 text-base font-bold text-foreground outline-none shadow-[inset_0_0_0_1px_rgba(26,31,43,0.18)] dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.16)]"
                  >
                    {options.repeats.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={24}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 -rotate-90 text-foreground/70"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <FieldLabel htmlFor="note">Poznámka (volitelné)</FieldLabel>

                <textarea
                  id="note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  className="min-h-4 w-full resize-none rounded-sm bg-primary px-4 py-3 text-base font-semibold text-foreground outline-none shadow-[inset_0_0_0_1px_rgba(26,31,43,0.18)] placeholder:text-foreground/20 dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.16)]"
                />
              </div>

              <div className="pt-2">
                <SecondaryButton>Uložit</SecondaryButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}