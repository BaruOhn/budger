"use client";

import { useMemo, useState } from "react";
import { Grid2x2 } from "lucide-react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Badge from "@/components/ui/Badge";
import Field from "@/components/ui/Field";
import {
  FIELD_HINT_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/field-control";
import MoneyInput from "@/components/ui/form/MoneyInput";
import NameField from "@/components/ui/form/NameField";
import type { FieldErrors } from "@/components/ui/form/form-errors";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import IconTile from "@/components/ui/IconTile";
import InlineAlert from "@/components/ui/InlineAlert";
import Strong from "@/components/ui/Strong";
import Switch from "@/components/ui/Switch";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import {
  AppearanceTiles,
  getColorSubView,
} from "@/features/categories/components/AppearancePicker";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import type { CategoryOption } from "@/features/categories/types";
import {
  formatAmountInput,
  INVALID_AMOUNT_MESSAGE,
  parseAmountInput,
  positiveAmountError,
  roundMoneyAmount,
} from "@/lib/amount";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/month-period";
import { recordNameError } from "@/lib/record-name";
import { cn } from "@/lib/utils";

import { createBudget, updateBudget } from "../actions";
import type { BudgetEditData } from "../types";

type LimitField = `limit-${string}`;

function limitField(categoryId: string): LimitField {
  return `limit-${categoryId}`;
}

/**
 * Vykreslí okno nového nebo upravovaného rozpočtu. Průběžný stav
 * rozdělení limitů je v pevné patičce, aby byl vidět i u dlouhého
 * seznamu kategorií.
 */
export default function BudgetModal({
  onClose,
  categories,
  walletId,
  monthKey,
  monthLabel,
  budgetToEdit,
  onDelete,
}: {
  onClose: () => void;
  categories: CategoryOption[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
  budgetToEdit?: BudgetEditData | null;

  // Smazání nabízí jen okno úpravy v detailu rozpočtu.
  onDelete?: () => void;
}) {
  const subView = useSubView<"color">();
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
  const { run, isPending, error, setError } = useServerAction();
  const { errors, showErrors, clearErrors } = useFormErrors<
    "name" | "total" | LimitField
  >(() => setError(null));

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

  const handleSubmit = () => {
    const numericTotal = parseAmountInput(totalAmount);
    const categoryLimits: Record<string, number> = {};
    const limitErrors: FieldErrors<LimitField> = {};

    if (useCategories) {
      for (const [id, value] of Object.entries(categoryAmounts)) {
        // Prázdné pole znamená kategorii bez limitu.
        if (!value.trim()) {
          continue;
        }

        const amount = parseAmountInput(value);

        if (amount === null) {
          limitErrors[limitField(id)] = INVALID_AMOUNT_MESSAGE;
        } else if (amount > 0) {
          categoryLimits[id] = amount;
        }
      }
    }

    const hasErrors = showErrors({
      name: recordNameError(name, "rozpočtu"),
      total:
        positiveAmountError(numericTotal) ??
        (stats.overAllocated > 0
          ? "Součet limitů kategorií nesmí překročit celkový rozpočet."
          : null),
      ...limitErrors,
    });

    // Neplatná částka má vždy chybu, podmínka je i pro TypeScript.
    if (hasErrors || numericTotal === null) {
      return;
    }

    const payload = {
      name: name.trim(),
      totalAmount: numericTotal,
      categoryLimits,
      color,
    };

    void run(
      () =>
        budgetToEdit
          ? updateBudget(walletId, budgetToEdit.id, payload)
          : createBudget(walletId, { ...payload, month: monthKey }),
      { onSuccess: onClose },
    );
  };

  const isDirty = useIsDirty({
    name,
    color,
    totalAmount,
    useCategories,
    categoryAmounts,
  });

  return (
    <FormModal
      title={budgetToEdit ? "Upravit rozpočet" : "Nový rozpočet"}
      submitLabel={budgetToEdit ? "Uložit změny" : "Vytvořit rozpočet"}
      size="lg"
      error={error}
      errorTitle="Rozpočet se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({
        onDelete: budgetToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      footerNote={
        // Stav se mění při psaní, proto zdvořilé oznámení, ne přerušující.
        useCategories && (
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
                <Strong className="text-inherit">
                  {formatCurrency(stats.overAllocated)}
                </Strong>
              </>
            ) : (
              <>
                Zbývá rozdělit{" "}
                <Strong className="text-inherit">
                  {formatCurrency(stats.remaining)}
                </Strong>{" "}
                z {formatCurrency(stats.total)}
              </>
            )}
          </InlineAlert>
        )
      }
      subView={subView}
      subViews={{
        color: getColorSubView(color, (nextColor) => {
          setColor(nextColor);
          subView.back();
        }),
      }}
    >
      <NameField
        label="Název rozpočtu"
        value={name}
        onChange={(value) => {
          setName(value);
          clearErrors(["name"]);
        }}
        error={errors.name}
        placeholder="Např. Rodinný rozpočet"
      />

      <AppearanceTiles idPrefix="budget" color={color} onOpen={subView.open} />

      <Field
        label={`Celkový rozpočet (${monthLabel})`}
        htmlFor="budget-total"
        required
        error={errors.total}
      >
        <MoneyInput
          value={totalAmount}
          onValueChange={(value) => {
            setTotalAmount(value);
            clearErrors(["total"]);
          }}
          required
        />
      </Field>

      {/* Plocha přepínače je stejně vysoká a odsazená jako pole nad ní. */}
      <div className="flex min-h-16 items-center justify-between gap-3 rounded-surface bg-surface-subtle px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <IconTile icon={Grid2x2} iconSize={18} className="size-9" />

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
          onChange={(checked) => {
            setUseCategories(checked);
            clearErrors(["total"]);
          }}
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
          {visibleCategories.map((category) => {
            const field = limitField(category.id);
            const limitError = errors[field];

            return (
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
                    <Badge className="mt-1">Archivováno</Badge>
                  )}

                  {limitError && (
                    <p
                      id={`${field}-error`}
                      role="alert"
                      className={cn(TEXT.caption, "text-danger")}
                    >
                      {limitError}
                    </p>
                  )}
                </div>

                <MoneyInput
                  compact
                  className="w-32 md:w-48"
                  aria-label={`Limit kategorie ${category.name}`}
                  aria-invalid={limitError ? true : undefined}
                  aria-describedby={limitError ? `${field}-error` : undefined}
                  value={categoryAmounts[category.id] ?? ""}
                  onValueChange={(value) => {
                    setCategoryAmounts((current) => ({
                      ...current,
                      [category.id]: value,
                    }));
                    // Změna limitu může opravit i součet nad celkovým rozpočtem.
                    clearErrors([field, "total"]);
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </FormModal>
  );
}
