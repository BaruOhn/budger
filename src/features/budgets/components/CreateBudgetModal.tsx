"use client";

import React, { useState, useMemo } from "react";
import { Grid2x2, ChevronDown } from "lucide-react";
import TransactionIcon from "@/features/transactions/components/TransactionIcon";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { BudgetCategoryOption } from "../types";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

// Pomocná funkce pro parsování čísel z inputu
const parseAmount = (value: string) => {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
};

export default function CreateBudgetModal({
  isOpen,
  onClose,
  categories,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories: BudgetCategoryOption[];
}) {
  const [totalAmount, setTotalAmount] = useState("10000");
  const [useCategories, setUseCategories] = useState(true);
  const [categoryAmounts, setCategoryAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      categories.map((cat) => [cat.id, cat.suggestedAmount ? String(cat.suggestedAmount) : ""])
    )
  );

  // Výpočty (memoizované pro výkon při velkém množství kategorií)
  const stats = useMemo(() => {
    const total = parseAmount(totalAmount);
    const allocated = useCategories
      ? Object.values(categoryAmounts).reduce((sum, val) => sum + parseAmount(val), 0)
      : 0;
    return {
      total,
      allocated,
      remaining: Math.max(total - allocated, 0),
    };
  }, [totalAmount, categoryAmounts, useCategories]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-[min(760px,calc(100vw-2rem))]">
      <form className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        
        {/* Sekce: Celková částka */}
        <div className="space-y-3">
          <label htmlFor="budget-total" className="text-sm font-extrabold text-foreground-muted uppercase tracking-wider">
            Celkový rozpočet
          </label>
          <div className="flex items-center rounded-2xl border border-secondary bg-surface px-6 focus-within:border-accent/50 transition-colors">
            <span className="text-4xl font-black text-foreground-muted/50">Kč</span>
            <input
              id="budget-total"
              inputMode="numeric"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="h-20 flex-1 bg-transparent px-4 text-right text-3xl font-black text-foreground outline-none placeholder:text-foreground/10"
              placeholder="0"
            />
          </div>
        </div>

        {/* Sekce: Toggle kategorií */}
        <div className="flex items-center justify-between gap-4 rounded-3xl border border-secondary bg-surface p-5 transition-all">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-accent shadow-inner">
              <Grid2x2 size={22} />
            </div>
            <div>
              <p className="text-lg font-black text-foreground">Detailní kategorie</p>
              <p className="text-sm font-bold text-foreground-muted text-balance">Nastavit specifické limity pro každou kategorii</p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={useCategories}
            onClick={() => setUseCategories(!useCategories)}
            className={cn(
              "relative h-9 w-16 shrink-0 rounded-full border-2 transition-all duration-300",
              useCategories ? "border-success bg-success" : "border-border bg-secondary"
            )}
          >
            <span className={cn(
              "absolute top-1 h-6 w-6 rounded-full bg-background shadow-md transition-transform duration-300",
              useCategories ? "translate-x-8" : "translate-x-1"
            )} />
          </button>
        </div>

        {/* Sekce: Seznam kategorií */}
        {useCategories && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex flex-col divide-y divide-border/50">
              {categories.map((category) => (
                <div key={category.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 py-4">
                  <TransactionIcon icon={category.icon} type="expense" />
                  
                  <p className="truncate text-base font-extrabold text-foreground">
                    {category.name}
                  </p>

                  <div className="flex h-12 w-32 items-center rounded-xl border border-secondary bg-surface px-3 focus-within:border-accent/40 transition-colors md:w-48">
                    <span className="text-sm font-black text-foreground-muted">Kč</span>
                    <input
                      inputMode="numeric"
                      value={categoryAmounts[category.id] ?? ""}
                      onChange={(e) => setCategoryAmounts(prev => ({ ...prev, [category.id]: e.target.value }))}
                      className="h-full w-full bg-transparent px-2 text-right text-base font-black text-foreground outline-none"
                      placeholder="0"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Sumář zbývající částky */}
            <div className="rounded-2xl bg-primary/50 p-4 text-center">
              <p className="text-sm font-bold text-foreground-muted">
                Zbývá rozdělit <span className={cn("font-black", stats.remaining > 0 ? "text-accent" : "text-success")}>
                  {formatCurrency(stats.remaining)}
                </span> z {formatCurrency(stats.total)}
              </p>
            </div>
          </div>
        )}

        {/* Akce */}
        <div className="pt-4">
          <Button variant="primary" type="submit" className="h-16 text-lg shadow-xl">
            Vytvořit rozpočet
          </Button>
        </div>
      </form>
    </Modal>
  );
}