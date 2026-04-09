"use client";

import React from "react";
import { ChevronLeft, Grid2x2, X } from "lucide-react";
import TransactionIcon from "@/components/transactions/TransactionIcon";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { BudgetCategoryOption } from "@/types/budgets";

function parseAmount(value: string) {
  const digitsOnly = value.replace(/[^\d]/g, "");
  return digitsOnly ? Number(digitsOnly) : 0;
}

export default function CreateBudgetModal({
  isOpen,
  onClose,
  categories,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories: BudgetCategoryOption[];
}) {
  const [totalAmount, setTotalAmount] = React.useState("10000");
  const [useCategories, setUseCategories] = React.useState(true);
  const [categoryAmounts, setCategoryAmounts] = React.useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        categories.map((category) => [
          category.id,
          category.suggestedAmount ? String(category.suggestedAmount) : "",
        ])
      )
  );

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

  const total = parseAmount(totalAmount);
  const allocated = useCategories
    ? Object.values(categoryAmounts).reduce((sum, value) => sum + parseAmount(value), 0)
    : 0;
  const remaining = Math.max(total - allocated, 0);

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
          "absolute left-1/2 top-4 bottom-4 w-[min(760px,calc(100vw-2rem))] -translate-x-1/2 rounded-4xl border border-secondary bg-background shadow-2xl",
          "max-lg:left-0 max-lg:right-0 max-lg:top-auto max-lg:bottom-0 max-lg:h-[80dvh] max-lg:w-full max-lg:translate-x-0 max-lg:rounded-t-4xl max-lg:rounded-b-none max-lg:border-x-0 max-lg:border-b-0"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Vytvořit nový rozpočet"
      >
        <div className="flex h-full flex-col overflow-hidden">
          <div className="sticky top-0 z-10 bg-background rounded-t-4xl px-5 pb-4 pt-4 md:px-7 md:pt-5">
            <div className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-secondary lg:hidden" />

            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={onClose}
                aria-label="Zpět"
                className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-primary hover:text-accent"
              >
                <ChevronLeft size={22} />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-primary hover:text-accent lg:flex"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-6 md:px-7 md:pb-7">
            <form className="mx-auto flex w-full max-w-140 flex-col gap-6">
              <div className="space-y-2">
                <label
                  htmlFor="budget-total"
                  className="text-sm font-extrabold text-foreground/75"
                >
                  Celkem
                </label>

                <div className="flex items-center rounded-2xl border border-secondary bg-surface px-4">
                  <span className="text-4xl font-black text-foreground/65">Kč</span>
                  <input
                    id="budget-total"
                    inputMode="numeric"
                    value={totalAmount}
                    onChange={(event) => setTotalAmount(event.target.value)}
                    className="h-16 flex-1 bg-transparent px-4 text-right text-2xl font-black text-foreground outline-none placeholder:text-foreground/25"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-secondary bg-surface px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-foreground/80">
                    <Grid2x2 size={20} />
                  </div>

                  <div>
                    <p className="text-base font-black text-foreground">
                      Nastavit rozpočet pro kategorie
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={useCategories}
                  onClick={() => setUseCategories((current) => !current)}
                  className={cn(
                    "relative h-8 w-14 shrink-0 rounded-full border transition-colors",
                    useCategories
                      ? "border-success bg-success/80"
                      : "border-secondary bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 h-6 w-6 rounded-full bg-background shadow-sm transition-transform",
                      useCategories ? "translate-x-7" : "translate-x-1"
                    )}
                  />
                </button>
              </div>

              {useCategories && (
                <>
                  <div className="flex flex-col gap-4">
                    {categories.map((category) => (
                      <div
                        key={category.id}
                        className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_220px]"
                      >
                        <div className="md:col-auto">
                          <TransactionIcon icon={category.icon} type="expense" />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-base font-extrabold text-foreground">
                            {category.name}
                          </p>
                        </div>

                        <div className="md:justify-self-end">
                          <div className="flex h-12 w-full items-center rounded-xl border border-secondary bg-surface px-3 md:w-55">
                            <span className="text-lg font-black text-foreground/60">Kč</span>
                            <input
                              inputMode="numeric"
                              value={categoryAmounts[category.id] ?? ""}
                              onChange={(event) =>
                                setCategoryAmounts((current) => ({
                                  ...current,
                                  [category.id]: event.target.value,
                                }))
                              }
                              className="h-full w-full bg-transparent px-3 text-right text-lg font-black text-foreground outline-none placeholder:text-foreground/20"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="pt-2 text-center text-sm font-black text-foreground/70 md:text-base">
                    Zbývá rozdělit {formatCurrency(remaining)} z {formatCurrency(total)}
                  </p>
                </>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  className="mx-auto flex min-h-12 min-w-36 items-center justify-center rounded-2xl border border-secondary bg-surface px-6 text-base font-black text-foreground transition-colors hover:bg-primary"
                >
                  Uložit
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}