"use client";

import React, { useMemo, useState, useTransition } from "react";

import { Grid2x2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import {
  formatAmountInput,
  INVALID_AMOUNT_MESSAGE,
  parseAmountInput,
  roundMoneyAmount,
} from "@/lib/amount";
import { formatExactCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { BudgetCategoryOption, BudgetEditData } from "../types";

import type { MonthKey } from "@/lib/history/period";

import Modal from "@/components/modals/Modal";
import AmountInput from "@/components/ui/AmountInput";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import { createBudget, updateBudget } from "../actions";

export default function CreateBudgetModal({
  isOpen,
  onClose,
  categories,
  walletId,
  monthKey,
  monthLabel,
  budgetToEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories: BudgetCategoryOption[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
  budgetToEdit?: BudgetEditData | null;
}) {
  const [name, setName] = useState(() => budgetToEdit?.name ?? "");

  const [totalAmount, setTotalAmount] = useState(() =>
    budgetToEdit ? formatAmountInput(budgetToEdit.totalAmount) : "",
  );

  const [useCategories, setUseCategories] = useState(() =>
    budgetToEdit ? Object.keys(budgetToEdit.categoryLimits).length > 0 : true,
  );

  const [categoryAmounts, setCategoryAmounts] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      Object.entries(budgetToEdit?.categoryLimits ?? {}).map(
        ([categoryId, amount]) => [categoryId, formatAmountInput(amount)],
      ),
    ),
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const visibleCategories = useMemo(() => {
    const existingCategoryIds = new Set(
      Object.keys(budgetToEdit?.categoryLimits ?? {}),
    );

    return categories.filter(
      (category) => !category.archived || existingCategoryIds.has(category.id),
    );
  }, [categories, budgetToEdit]);

  const stats = useMemo(() => {
    // Rozepsaná nebo neplatná částka se do průběžného součtu nepočítá.
    const total = parseAmountInput(totalAmount) ?? 0;

    const allocated = useCategories
      ? Object.values(categoryAmounts).reduce(
          (sum, value) =>
            roundMoneyAmount(sum + (parseAmountInput(value) ?? 0)),
          0,
        )
      : 0;

    const balance = roundMoneyAmount(total - allocated);

    return {
      total,
      allocated,

      remaining: Math.max(balance, 0),

      overAllocated: Math.max(-balance, 0),
    };
  }, [totalAmount, categoryAmounts, useCategories]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    setError(null);

    const normalizedName = name.trim();

    if (!normalizedName) {
      setError("Zadejte název rozpočtu.");

      return;
    }

    if (stats.total <= 0) {
      setError("Zadejte platnou celkovou částku rozpočtu.");

      return;
    }

    if (stats.overAllocated > 0) {
      setError("Součet limitů kategorií nesmí překročit celkový rozpočet.");

      return;
    }

    const finalCategoryLimits: Record<string, number> = {};

    if (useCategories) {
      for (const [id, value] of Object.entries(categoryAmounts)) {
        // Prázdné pole znamená kategorii bez limitu.
        if (!value.trim()) {
          continue;
        }

        const amount = parseAmountInput(value);

        if (amount === null) {
          setError(INVALID_AMOUNT_MESSAGE);

          return;
        }

        if (amount > 0) {
          finalCategoryLimits[id] = amount;
        }
      }
    }

    startTransition(async () => {
      const result = budgetToEdit
        ? await updateBudget(walletId, budgetToEdit.id, {
            name: normalizedName,
            totalAmount: stats.total,
            categoryLimits: finalCategoryLimits,
          })
        : await createBudget(walletId, {
            name: normalizedName,
            month: monthKey,
            totalAmount: stats.total,
            categoryLimits: finalCategoryLimits,
          });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="w-[min(760px,calc(100vw-2rem))]"
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-2xl flex-col gap-8"
      >
        {/*
         * Popisky a pole přes `Field` jako v ostatních formulářích (R3):
         * popisek bez verzálek, pole bez rámečku, stejný stav při zaměření.
         */}
        <Field label="Název rozpočtu" htmlFor="budget-name">
          <input
            id="budget-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Např. Rodinný rozpočet"
            required
            className="
              w-full
              bg-transparent
              font-bold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
          />
        </Field>

        <Field
          label={`Celkový rozpočet (${monthLabel})`}
          htmlFor="budget-total"
          controlClassName="min-h-20"
        >
          <span className="mr-3 text-3xl font-black text-foreground-muted">
            Kč
          </span>

          <AmountInput
            id="budget-total"
            value={totalAmount}
            onValueChange={setTotalAmount}
            className="text-3xl"
            required
          />
        </Field>

        {/* Přepínač kategorií – plocha bez rámečku jako pole nad ním. */}
        <div
          className={cn(
            "flex items-center justify-between gap-4",
            "rounded-3xl",
            "bg-surface-subtle p-5",
          )}
        >
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex size-12 shrink-0",
                "items-center justify-center",
                "rounded-3xl",
                "bg-primary-subtle text-primary",
              )}
            >
              <Grid2x2 size={22} />
            </div>

            <div>
              <p
                id="budget-categories-label"
                className="text-lg font-black text-foreground"
              >
                Detailní kategorie
              </p>

              <p
                id="budget-categories-description"
                className="text-balance text-sm font-bold text-foreground-muted"
              >
                {useCategories
                  ? "Nastavit specifické limity pro každou kategorii"
                  : "Bez kategorií rozpočet sleduje všechny výdaje měsíce"}
              </p>
            </div>
          </div>

          {/*
           * Přepínač nemá vlastní text – čtečka by oznámila jen „přepínač,
           * vypnuto“. Jméno a popis si proto bere z textů vlevo (FE-22).
           */}
          <button
            type="button"
            role="switch"
            aria-checked={useCategories}
            aria-labelledby="budget-categories-label"
            aria-describedby="budget-categories-description"
            onClick={() => setUseCategories((current) => !current)}
            className={cn(
              "relative h-9 w-16 shrink-0",
              "rounded-full border-2",
              "transition-[background-color,border-color]",
              useCategories
                ? "border-primary bg-primary"
                : "border-border-strong bg-surface-active",
            )}
          >
            <span
              className={cn(
                "absolute top-1 size-6",
                "rounded-full",
                "bg-primary-foreground",
                "shadow-md",
                "transition-transform duration-300",
                useCategories ? "translate-x-0" : "translate-x-1",
              )}
            />
          </button>
        </div>

        {/* Kategorie */}
        {useCategories && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex max-h-64 flex-col divide-y divide-border overflow-y-auto pr-2">
              {visibleCategories.map((category) => (
                <div
                  key={category.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4"
                >
                  <CategoryIcon
                    icon={category.icon}
                    color={category.color}
                    size={40}
                  />

                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold text-foreground">
                      {category.name}
                    </p>

                    {category.archived && (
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

                  {/* Stejný vzhled a zaměření jako `Field`, jen menší. */}
                  <div
                    className={cn(
                      "flex h-12 w-32 items-center",
                      "rounded-3xl",
                      "bg-surface-subtle px-3",
                      "transition-[background-color,box-shadow]",
                      "focus-within:bg-surface",
                      "focus-within:ring-2",
                      "focus-within:ring-inset",
                      "focus-within:ring-focus-ring/60",
                      "md:w-48",
                    )}
                  >
                    <span className="text-sm font-black text-foreground-muted">
                      Kč
                    </span>

                    <AmountInput
                      aria-label={`Limit kategorie ${category.name}`}
                      value={categoryAmounts[category.id] ?? ""}
                      onValueChange={(value) =>
                        setCategoryAmounts((current) => ({
                          ...current,
                          [category.id]: value,
                        }))
                      }
                      className="h-full px-2 text-base"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              className={cn(
                "rounded-3xl p-4 text-center",
                stats.overAllocated > 0
                  ? "bg-danger-subtle"
                  : stats.remaining === 0
                    ? "bg-success-subtle"
                    : "bg-primary-subtle",
              )}
            >
              <p className="text-sm font-bold text-foreground-muted">
                {stats.overAllocated > 0 ? (
                  <>
                    Limity překračují rozpočet o{" "}
                    <span className="font-black text-danger">
                      {formatExactCurrency(stats.overAllocated)}
                    </span>
                  </>
                ) : (
                  <>
                    Zbývá rozdělit{" "}
                    <span
                      className={cn(
                        "font-black",
                        stats.remaining === 0 ? "text-success" : "text-primary",
                      )}
                    >
                      {formatExactCurrency(stats.remaining)}
                    </span>{" "}
                    z {formatExactCurrency(stats.total)}
                  </>
                )}
              </p>
            </div>
          </div>
        )}

        {error && (
          <InlineAlert tone="danger" title="Rozpočet se nepodařilo uložit">
            {error}
          </InlineAlert>
        )}

        <div className="pt-4">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
              : budgetToEdit
                ? "Upravit rozpočet"
                : "Vytvořit rozpočet"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
