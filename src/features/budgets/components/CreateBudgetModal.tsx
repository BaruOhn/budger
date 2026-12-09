"use client";

import {
  FIELD_HINT_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/fieldControl";
import React, { useId, useMemo, useState, useTransition } from "react";

import { Grid2x2 } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import {
  formatAmountInput,
  INVALID_AMOUNT_MESSAGE,
  parseAmountInput,
  roundMoneyAmount,
} from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { BudgetCategoryOption, BudgetEditData } from "../types";

import type { MonthKey } from "@/lib/history/period";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import InlineAlert from "@/components/ui/InlineAlert";
import Switch from "@/components/ui/Switch";

import { createBudget, updateBudget } from "../actions";

import { useSubView } from "@/components/modals/useSubView";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import { DEFAULT_COLOR } from "@/lib/defaultColors";

export default function CreateBudgetModal({
  isOpen,
  onClose,
  categories,
  walletId,
  monthKey,
  monthLabel,
  budgetToEdit,
  onDelete,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories: BudgetCategoryOption[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
  budgetToEdit?: BudgetEditData | null;

  // Smazat v patičce okna úpravy (rozhodnutí 27, z detailu rozpočtu).
  onDelete?: () => void;
}) {
  const [name, setName] = useState(() => budgetToEdit?.name ?? "");

  // Barva rozpočtu; nový rozpočet začíná výchozí fialovou.
  const [color, setColor] = useState(
    () => budgetToEdit?.color ?? DEFAULT_COLOR,
  );

  const subView = useSubView<AppearanceView>();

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

  const formId = useId();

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
      setError("Zadej název rozpočtu.");

      return;
    }

    if (stats.total <= 0) {
      setError("Zadej platnou celkovou částku rozpočtu.");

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
            color,
          })
        : await createBudget(walletId, {
            name: normalizedName,
            month: monthKey,
            totalAmount: stats.total,
            categoryLimits: finalCategoryLimits,
            color,
          });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({
    name,
    color,
    totalAmount,
    useCategories,
    categoryAmounts,
  });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: budgetToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      // Standardní hlavička a tlačítko v pevné patičce (MOD1b).
      title={
        subView.isForm
          ? budgetToEdit
            ? "Upravit rozpočet"
            : "Nový rozpočet"
          : APPEARANCE_VIEW_TITLES.color
      }
      // Výběr barvy jako dílčí pohled okna (rozhodnutí 25).
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
          /*
           * Stav rozdělení je v pevné patičce nad tlačítkem (rozhodnutí 28),
           * aby byl vidět i při posouvání dlouhého seznamu limitů. Mění se při
           * psaní, proto zdvořilé oznámení („status“), ne přerušující („alert“).
           */
          <div className="flex flex-col gap-4">
            {useCategories && (
              <InlineAlert
                role="status"
                tone={
                  stats.overAllocated > 0
                    ? "danger"
                    : stats.remaining === 0
                      ? "success"
                      : "info"
                }
              >
                {stats.overAllocated > 0 ? (
                  <>
                    Limity překračují rozpočet o{" "}
                    <strong className="font-black">
                      {formatCurrency(stats.overAllocated)}
                    </strong>
                  </>
                ) : (
                  <>
                    Zbývá rozdělit{" "}
                    <strong className="font-black">
                      {formatCurrency(stats.remaining)}
                    </strong>{" "}
                    z {formatCurrency(stats.total)}
                  </>
                )}
              </InlineAlert>
            )}
            <Button
              variant="primary"
              size="lg"
              type="submit"
              form={formId}
              disabled={isPending}
              className="h-16 w-full text-lg"
            >
              {isPending
                ? "Ukládám..."
                : budgetToEdit
                  ? "Uložit změny"
                  : "Vytvořit rozpočet"}
            </Button>
          </div>
        )
      }
    >
      {!subView.isForm ? (
        <AppearanceSubView
          view="color"
          color={color}
          onColorChange={(nextColor) => {
            setColor(nextColor);
            subView.back();
          }}
        />
      ) : (
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          {/*
           * Popisky a pole přes `Field` jako v ostatních formulářích (R3):
           * popisek bez verzálek, pole bez rámečku, stejný stav při zaměření.
           */}
          <Field label="Název rozpočtu" htmlFor="budget-name">
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Např. Rodinný rozpočet"
              required
            />
          </Field>

          {/* Barva lišty čerpání (přání uživatelky 9. 12. 2026). */}
          <AppearanceTiles
            idPrefix="budget"
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />

          <Field
            label={`Celkový rozpočet (${monthLabel})`}
            htmlFor="budget-total"
          >
            <MoneyInput
              value={totalAmount}
              onValueChange={setTotalAmount}
              required
            />
          </Field>

          {/*
           * Přepínač kategorií – plocha stejně vysoká a odsazená jako pole
           * nad ním (`min-h-16`, `px-4`); delší popis na úzkém displeji
           * ji může zvětšit.
           */}
          <div
            className={cn(
              "flex min-h-16 items-center justify-between gap-3",
              "rounded-3xl",
              "bg-surface-subtle px-4 py-2",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  "flex size-9 shrink-0",
                  "items-center justify-center",
                  "rounded-full",
                  "bg-primary-subtle text-primary",
                )}
              >
                <Grid2x2 size={18} aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <p
                  id="budget-categories-label"
                  className={cn(FIELD_VALUE_CLASS, "leading-tight")}
                >
                  Detailní kategorie
                </p>

                <p
                  id="budget-categories-description"
                  className={cn(FIELD_HINT_CLASS, "text-balance")}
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
            <Switch
              checked={useCategories}
              onChange={setUseCategories}
              ariaLabelledBy="budget-categories-label"
              ariaDescribedBy="budget-categories-description"
            />
          </div>

          {/* Kategorie */}
          {useCategories && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
              {/*
               * Bez vlastního posuvníku (rozhodnutí 28) – posouvá se celý
               * obsah okna, dva posuvníky v sobě se špatně ovládaly. Řádky
               * jsou nižší, aby se jich do okna vešlo víc.
               */}
              <div className="flex flex-col divide-y divide-border">
                {visibleCategories.map((category) => (
                  <div
                    key={category.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2"
                  >
                    <CategoryIcon
                      icon={category.icon}
                      color={category.color}
                      size={32}
                    />

                    <div className="min-w-0">
                      <p className={cn(FIELD_VALUE_CLASS, "truncate")}>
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

                    {/* Menší pole částky v seznamu limitů (MOD1f). */}
                    <MoneyInput
                      compact
                      className="w-32 md:w-48"
                      aria-label={`Limit kategorie ${category.name}`}
                      value={categoryAmounts[category.id] ?? ""}
                      onValueChange={(value) =>
                        setCategoryAmounts((current) => ({
                          ...current,
                          [category.id]: value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <InlineAlert tone="danger" title="Rozpočet se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      )}
    </Modal>
  );
}
