"use client";

import React, { useMemo, useState, useTransition } from "react";

import { Grid2x2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { BudgetCategoryOption, BudgetEditData } from "../types";

import type { MonthKey } from "@/lib/history/period";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import InlineAlert from "@/components/ui/InlineAlert";

import { createBudget, updateBudget } from "../actions";

const parseAmount = (value: string) => {
  const digits = value.replace(/[^\d]/g, "");

  return digits ? Number(digits) : 0;
};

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
    budgetToEdit ? String(budgetToEdit.totalAmount) : "",
  );

  const [useCategories, setUseCategories] = useState(() =>
    budgetToEdit ? Object.keys(budgetToEdit.categoryLimits).length > 0 : true,
  );

  const [categoryAmounts, setCategoryAmounts] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      Object.entries(budgetToEdit?.categoryLimits ?? {}).map(
        ([categoryId, amount]) => [categoryId, String(amount)],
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
    const total = parseAmount(totalAmount);

    const allocated = useCategories
      ? Object.values(categoryAmounts).reduce(
          (sum, value) => sum + parseAmount(value),
          0,
        )
      : 0;

    const balance = total - allocated;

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
      Object.entries(categoryAmounts).forEach(([id, value]) => {
        const amount = parseAmount(value);

        if (amount > 0) {
          finalCategoryLimits[id] = amount;
        }
      });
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
        <div className="space-y-3">
          <label
            htmlFor="budget-name"
            className="text-sm font-extrabold uppercase tracking-wider text-foreground-muted"
          >
            Název rozpočtu
          </label>

          <input
            id="budget-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Např. Rodinný rozpočet"
            required
            className={cn(
              "h-14 w-full",
              "rounded-3xl",
              "border border-border",
              "bg-surface-subtle px-5",
              "font-bold text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
              "focus:border-primary",
              "focus:bg-surface",
              "focus:ring-4",
              "focus:ring-focus-ring/20",
            )}
          />
        </div>

        {/* Celková částka */}
        <div className="space-y-3">
          <label
            htmlFor="budget-total"
            className="text-sm font-extrabold uppercase tracking-wider text-foreground-muted"
          >
            Celkový rozpočet ({monthLabel})
          </label>

          <div
            className={cn(
              "flex items-center",
              "rounded-3xl",
              "border border-border",
              "bg-surface-subtle px-6",
              "transition-[background-color,border-color,box-shadow]",
              "focus-within:border-primary",
              "focus-within:bg-surface",
              "focus-within:ring-4",
              "focus-within:ring-focus-ring/20",
            )}
          >
            <span className="text-3xl font-black text-foreground-disabled md:text-4xl">
              Kč
            </span>

            <input
              id="budget-total"
              inputMode="numeric"
              value={totalAmount}
              onChange={(event) => setTotalAmount(event.target.value)}
              className={cn(
                "h-20 flex-1",
                "bg-transparent px-4",
                "text-right text-3xl font-black",
                "text-foreground",
                "outline-none",
                "placeholder:text-foreground-disabled",
              )}
              placeholder="0"
              required
            />
          </div>
        </div>

        {/* Toggle kategorií */}
        <div
          className={cn(
            "flex items-center justify-between gap-4",
            "rounded-3xl border border-border",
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
              <p className="text-lg font-black text-foreground">
                Detailní kategorie
              </p>

              <p className="text-balance text-sm font-bold text-foreground-muted">
                {useCategories
                  ? "Nastavit specifické limity pro každou kategorii"
                  : "Bez kategorií rozpočet sleduje všechny výdaje měsíce"}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={useCategories}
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

                  <div
                    className={cn(
                      "flex h-12 w-32 items-center",
                      "rounded-3xl",
                      "border border-border",
                      "bg-surface-subtle px-3",
                      "transition-[background-color,border-color,box-shadow]",
                      "focus-within:border-primary",
                      "focus-within:bg-surface",
                      "focus-within:ring-4",
                      "focus-within:ring-focus-ring/20",
                      "md:w-48",
                    )}
                  >
                    <span className="text-sm font-black text-foreground-muted">
                      Kč
                    </span>

                    <input
                      inputMode="numeric"
                      value={categoryAmounts[category.id] ?? ""}
                      onChange={(event) =>
                        setCategoryAmounts((current) => ({
                          ...current,
                          [category.id]: event.target.value,
                        }))
                      }
                      className={cn(
                        "h-full w-full",
                        "bg-transparent px-2",
                        "text-right text-base font-black",
                        "text-foreground",
                        "outline-none",
                        "placeholder:text-foreground-disabled",
                      )}
                      placeholder="0"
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
                      {formatCurrency(stats.overAllocated)}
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
                      {formatCurrency(stats.remaining)}
                    </span>{" "}
                    z {formatCurrency(stats.total)}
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
