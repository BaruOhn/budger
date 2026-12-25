"use client";

import {
  useId,
  useMemo,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";
import { Grid2x2 } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import {
  FIELD_HINT_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/field-control";
import MoneyInput from "@/components/ui/form/MoneyInput";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import Switch from "@/components/ui/Switch";
import { TEXT } from "@/components/ui/typography";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  formatAmountInput,
  INVALID_AMOUNT_MESSAGE,
  parseAmountInput,
  roundMoneyAmount,
} from "@/lib/amount";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/month-period";
import { cn } from "@/lib/utils";

import { createBudget, updateBudget } from "../actions";
import { MAX_BUDGET_NAME_LENGTH } from "../constants";
import type { BudgetCategoryOption, BudgetEditData } from "../types";

/**
 * Vykreslí okno nového nebo upravovaného rozpočtu. Průběžný stav
 * rozdělení limitů je v pevné patičce, aby byl vidět i u dlouhého
 * seznamu kategorií.
 */
export default function BudgetModal({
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

  // Smazání nabízí jen okno úpravy v detailu rozpočtu.
  onDelete?: () => void;
}) {
  const formId = useId();
  const subView = useSubView<AppearanceView>();
  const [name, setName] = useState(() => budgetToEdit?.name ?? "");
  const [color, setColor] = useState(
    () => budgetToEdit?.color ?? DEFAULT_COLOR,
  );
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

  // Archivovanou kategorii ukážeme jen u rozpočtu, který ji už má.
  const visibleCategories = useMemo(() => {
    const existingCategoryIds = new Set(
      Object.keys(budgetToEdit?.categoryLimits ?? {}),
    );

    return categories.filter(
      (category) => !category.archived || existingCategoryIds.has(category.id),
    );
  }, [categories, budgetToEdit]);

  const stats = useMemo(() => {
    // Rozepsanou nebo neplatnou částku do průběžného součtu nepočítáme.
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
      remaining: Math.max(balance, 0),
      overAllocated: Math.max(-balance, 0),
    };
  }, [totalAmount, categoryAmounts, useCategories]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const normalizedName = name.trim();

    if (!normalizedName) {
      setError("Zadej název rozpočtu.");

      return;
    }

    if (normalizedName.length > MAX_BUDGET_NAME_LENGTH) {
      setError(
        `Název rozpočtu může mít maximálně ${MAX_BUDGET_NAME_LENGTH} znaků.`,
      );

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

    const payload = {
      name: normalizedName,
      totalAmount: stats.total,
      categoryLimits: finalCategoryLimits,
      color,
    };

    startTransition(async () => {
      const result = budgetToEdit
        ? await updateBudget(walletId, budgetToEdit.id, payload)
        : await createBudget(walletId, { ...payload, month: monthKey });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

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
      title={
        subView.isForm
          ? budgetToEdit
            ? "Upravit rozpočet"
            : "Nový rozpočet"
          : APPEARANCE_VIEW_TITLES.color
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
          <div className="flex flex-col gap-4">
            {/* Stav se mění při psaní, proto zdvořilé oznámení, ne přerušující. */}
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
              size="xl"
              type="submit"
              form={formId}
              disabled={isPending}
            >
              {isPending
                ? "Ukládám…"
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
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field
            label="Název rozpočtu"
            htmlFor="budget-name"
            description={`${name.length}/${MAX_BUDGET_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={MAX_BUDGET_NAME_LENGTH}
              placeholder="Např. Rodinný rozpočet"
              required
            />
          </Field>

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

          {/* Plocha přepínače je stejně vysoká a odsazená jako pole nad ní. */}
          <div className="flex min-h-16 items-center justify-between gap-3 rounded-surface bg-surface-subtle px-4 py-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary">
                <Grid2x2 size={18} aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <p
                  id="budget-categories-label"
                  className={cn(FIELD_VALUE_CLASS, "leading-tight")}
                >
                  Limity kategorií
                </p>

                <p
                  id="budget-categories-description"
                  className={cn(FIELD_HINT_CLASS, "text-balance")}
                >
                  {useCategories
                    ? "Urči, kolik chceš utratit v jednotlivých kategoriích"
                    : "Bez kategorií rozpočet sleduje všechny výdaje měsíce"}
                </p>
              </div>
            </div>

            {/* Přepínač nemá vlastní text, jméno a popis bere z textů vlevo. */}
            <Switch
              checked={useCategories}
              onChange={setUseCategories}
              ariaLabelledBy="budget-categories-label"
              ariaDescribedBy="budget-categories-description"
            />
          </div>

          {/*
           * Seznam nemá vlastní posuvník, posouvá se celé okno. Dva posuvníky
           * v sobě se špatně ovládají.
           */}
          {useCategories && (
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
                        className={cn(
                          TEXT.label,
                          "mt-1 inline-flex rounded-full bg-surface-active px-2 py-0.5",
                        )}
                      >
                        Archivováno
                      </span>
                    )}
                  </div>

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
