"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";

import { Grid2x2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import {
  BudgetCategoryOption,
  BudgetEditData,
} from "../types";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

import {
  createBudget,
  updateBudget,
} from "../actions";

const parseAmount = (
  value: string,
) => {
  const digits = value.replace(/[^\d]/g, "");

  return digits ? Number(digits) : 0;
};

export default function CreateBudgetModal({
  isOpen,
  onClose,
  categories,
  walletId,
  budgetToEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories: BudgetCategoryOption[];
  walletId: string;
  budgetToEdit?: BudgetEditData | null;
}) {
  const [totalAmount, setTotalAmount] =
    useState("");

  const [useCategories, setUseCategories] =
    useState(true);

  const [
    categoryAmounts,
    setCategoryAmounts,
  ] = useState<Record<string, string>>({});

  const [isPending, startTransition] =
    useTransition();

  useEffect(() => {
    if (isOpen && budgetToEdit) {
      setTotalAmount(
        budgetToEdit.totalAmount.toString(),
      );

      const limits: Record<string, string> =
        {};

      Object.entries(
        budgetToEdit.categoryLimits,
      ).forEach(([id, value]) => {
        limits[id] = value.toString();
      });

      setCategoryAmounts(limits);

      setUseCategories(
        Object.keys(limits).length > 0,
      );

      return;
    }

    if (isOpen) {
      setTotalAmount("");
      setCategoryAmounts({});
      setUseCategories(true);
    }
  }, [isOpen, budgetToEdit]);

  const stats = useMemo(() => {
    const total = parseAmount(totalAmount);

    const allocated = useCategories
      ? Object.values(categoryAmounts).reduce(
        (sum, value) =>
          sum + parseAmount(value),
        0,
      )
      : 0;

    const balance = total - allocated;

    return {
      total,
      allocated,

      remaining: Math.max(
        balance,
        0,
      ),

      overAllocated: Math.max(
        -balance,
        0,
      ),
    };
  }, [
    totalAmount,
    categoryAmounts,
    useCategories,
  ]);

  const handleSubmit = (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (stats.total <= 0) {
      alert(
        "Zadejte platnou celkovou částku rozpočtu.",
      );

      return;
    }

    if (stats.overAllocated > 0) {
      alert(
        "Součet limitů kategorií nesmí překročit celkový rozpočet.",
      );

      return;
    }

    const now = new Date();

    const startDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    );

    const endDate = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
    );

    const monthNames = [
      "Leden",
      "Únor",
      "Březen",
      "Duben",
      "Květen",
      "Červen",
      "Červenec",
      "Srpen",
      "Září",
      "Říjen",
      "Listopad",
      "Prosinec",
    ];

    const budgetName =
      `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

    const finalCategoryLimits: Record<
      string,
      number
    > = {};

    if (useCategories) {
      Object.entries(categoryAmounts).forEach(
        ([id, value]) => {
          const amount =
            parseAmount(value);

          if (amount > 0) {
            finalCategoryLimits[id] =
              amount;
          }
        },
      );
    }

    startTransition(async () => {
      try {
        if (budgetToEdit) {
          await updateBudget(
            walletId,
            budgetToEdit.id,
            {
              totalAmount: stats.total,
              categoryLimits:
                finalCategoryLimits,
            },
          );
        } else {
          await createBudget(walletId, {
            name: budgetName,
            totalAmount: stats.total,
            startDate,
            endDate,
            categoryLimits:
              finalCategoryLimits,
          });
        }

        onClose();
      } catch {
        alert(
          "Při ukládání rozpočtu došlo k chybě.",
        );
      }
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
        {/* Celková částka */}
        <div className="space-y-3">
          <label
            htmlFor="budget-total"
            className="text-sm font-extrabold uppercase tracking-wider text-foreground-muted"
          >
            Celkový rozpočet (aktuální měsíc)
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
              onChange={(event) =>
                setTotalAmount(
                  event.target.value,
                )
              }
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
                Nastavit specifické limity pro
                každou kategorii
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={useCategories}
            onClick={() =>
              setUseCategories(
                (current) => !current,
              )
            }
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
                useCategories
                  ? "translate-x-0"
                  : "translate-x-1",
              )}
            />
          </button>
        </div>

        {/* Kategorie */}
        {useCategories && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex max-h-64 flex-col divide-y divide-border overflow-y-auto pr-2">
              {categories.map(
                (category) => (
                  <div
                    key={category.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4"
                  >
                    <CategoryIcon
                      icon={category.icon}
                      color={category.color}
                      size={40}
                    />

                    <p className="truncate text-base font-extrabold text-foreground">
                      {category.name}
                    </p>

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
                        value={
                          categoryAmounts[
                          category.id
                          ] ?? ""
                        }
                        onChange={(event) =>
                          setCategoryAmounts(
                            (current) => ({
                              ...current,
                              [category.id]:
                                event.target
                                  .value,
                            }),
                          )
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
                ),
              )}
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
                      {formatCurrency(
                        stats.overAllocated,
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    Zbývá rozdělit{" "}
                    <span
                      className={cn(
                        "font-black",
                        stats.remaining === 0
                          ? "text-success"
                          : "text-primary",
                      )}
                    >
                      {formatCurrency(
                        stats.remaining,
                      )}
                    </span>{" "}
                    z{" "}
                    {formatCurrency(
                      stats.total,
                    )}
                  </>
                )}
              </p>
            </div>
          </div>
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