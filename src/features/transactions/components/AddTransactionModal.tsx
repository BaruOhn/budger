"use client";

import React, { useMemo, useState, useTransition } from "react";

import { cn } from "@/lib/utils";

import {
  dateOnlyToUtcDate,
  isDateOnlyString,
  localDateToDateOnly,
} from "@/lib/dateOnly";

import type {
  AddTransactionFormOptions,
  TransactionCategoryOption,
  TransactionItem,
  TransactionType,
} from "../types";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TagBadge from "@/features/tags/components/TagBadge";

import TransactionCategoryPicker from "./TransactionCategoryPicker";

import { createTransaction, updateTransaction } from "../actions";

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string;
  transactionToEdit?: TransactionItem | null;
}

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId,
  transactionToEdit,
}: AddTransactionModalProps) {
  const [transactionType, setTransactionType] = useState<TransactionType>(
    () => transactionToEdit?.type ?? "expense",
  );

  const [amount, setAmount] = useState(() =>
    transactionToEdit ? String(transactionToEdit.rawAmount) : "",
  );

  const [categoryId, setCategoryId] = useState(
    () => transactionToEdit?.categoryId ?? "",
  );

  const [note, setNote] = useState(() => transactionToEdit?.note ?? "");

  const [transactionDate, setTransactionDate] = useState<string>(
    () => transactionToEdit?.date ?? localDateToDateOnly(new Date()),
  );

  const [selectedTags, setSelectedTags] = useState<string[]>(() => [
    ...(transactionToEdit?.tagIds ?? []),
  ]);

  const [excludedBudgetIds, setExcludedBudgetIds] = useState<string[]>(() => [
    ...(transactionToEdit?.excludedBudgetIds ?? []),
  ]);

  const [isPending, startTransition] = useTransition();

  const currentArchivedCategory =
    useMemo<TransactionCategoryOption | null>(() => {
      if (!transactionToEdit) {
        return null;
      }

      const isStillActive = options.categories.some(
        (category) => category.value === transactionToEdit.categoryId,
      );

      if (isStillActive) {
        return null;
      }

      return {
        value: transactionToEdit.categoryId,

        label: transactionToEdit.category,

        type: transactionToEdit.type,

        icon: transactionToEdit.icon,

        color: transactionToEdit.categoryColor,

        archived: true,
      };
    }, [options.categories, transactionToEdit]);

  const availableCategories = useMemo(() => {
    const activeCategories = options.categories.filter(
      (category) => category.type === transactionType,
    );

    /*
     * Archivovanou kategorii vložíme
     * pouze tehdy, když je právě současnou
     * hodnotou editované transakce.
     *
     * Jakmile uživatel zvolí jinou kategorii,
     * archivovaná možnost ze seznamu zmizí.
     */
    if (
      currentArchivedCategory &&
      currentArchivedCategory.type === transactionType &&
      categoryId === currentArchivedCategory.value
    ) {
      return [currentArchivedCategory, ...activeCategories];
    }

    return activeCategories;
  }, [
    options.categories,
    transactionType,
    currentArchivedCategory,
    categoryId,
  ]);

  const visibleTags = useMemo(
    () =>
      options.tags.filter(
        (tag) => !tag.archived || selectedTags.includes(tag.id),
      ),
    [options.tags, selectedTags],
  );

  const transactionMonth = isDateOnlyString(transactionDate)
    ? transactionDate.slice(0, 7)
    : null;

  /*
   * Rozpočet je způsobilý k automatickému
   * zahrnutí, když odpovídá měsíci i kategorii.
   */
  const eligibleBudgets = useMemo(() => {
    if (transactionType !== "expense" || !transactionMonth || !categoryId) {
      return [];
    }

    return options.budgets.filter(
      (budget) =>
        budget.month === transactionMonth &&
        budget.categoryIds.includes(categoryId),
    );
  }, [options.budgets, transactionMonth, transactionType, categoryId]);

  const transactionDateLabel = useMemo(() => {
    if (!isDateOnlyString(transactionDate)) {
      return "Vyberte datum";
    }

    return new Intl.DateTimeFormat("cs-CZ", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dateOnlyToUtcDate(transactionDate));
  }, [transactionDate]);

  const changeTransactionType = (type: TransactionType) => {
    if (type === transactionType) {
      return;
    }

    setTransactionType(type);

    /*
     * Kategorie předchozího typu už
     * pro nový typ není platná.
     */
    setCategoryId("");

    /*
     * Po změně typu už předchozí výjimky
     * nemusejí odpovídat automatickým pravidlům.
     */
    setExcludedBudgetIds([]);
  };

  const changeTransactionDate = (value: string) => {
    setTransactionDate(value);

    if (
      transactionType !== "expense" ||
      !isDateOnlyString(value) ||
      !categoryId
    ) {
      setExcludedBudgetIds([]);
      return;
    }

    const month = value.slice(0, 7);

    const validBudgetIds = new Set(
      options.budgets
        .filter(
          (budget) =>
            budget.month === month && budget.categoryIds.includes(categoryId),
        )
        .map((budget) => budget.id),
    );

    /*
     * Ponecháme pouze výjimky, které jsou
     * stále platné pro nové datum.
     */
    setExcludedBudgetIds((current) =>
      current.filter((budgetId) => validBudgetIds.has(budgetId)),
    );
  };

  const changeCategory = (value: string) => {
    setCategoryId(value);

    if (transactionType !== "expense" || !isDateOnlyString(transactionDate)) {
      setExcludedBudgetIds([]);
      return;
    }

    const month = transactionDate.slice(0, 7);

    const validBudgetIds = new Set(
      options.budgets
        .filter(
          (budget) =>
            budget.month === month && budget.categoryIds.includes(value),
        )
        .map((budget) => budget.id),
    );

    /*
     * Výjimka rozpočtu se nesmí přenést
     * ke kategorii, pro kterou rozpočet
     * automaticky neplatí.
     */
    setExcludedBudgetIds((current) =>
      current.filter((budgetId) => validBudgetIds.has(budgetId)),
    );
  };

  const toggleBudgetVisibility = (budgetId: string) => {
    setExcludedBudgetIds((current) =>
      current.includes(budgetId)
        ? current.filter((id) => id !== budgetId)
        : [...current, budgetId],
    );
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags((current) =>
      current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId],
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      alert("Zadejte prosím platnou částku.");

      return;
    }

    if (!categoryId) {
      alert("Vyberte prosím kategorii.");

      return;
    }

    if (!isDateOnlyString(transactionDate)) {
      alert("Vyberte prosím platné datum.");

      return;
    }

    /*
     * Do server action posíláme pouze výjimky,
     * které stále odpovídají aktuálnímu datu,
     * kategorii a typu transakce.
     */
    const eligibleBudgetIdSet = new Set(
      eligibleBudgets.map((budget) => budget.id),
    );

    const validExcludedBudgetIds =
      transactionType === "expense"
        ? excludedBudgetIds.filter((budgetId) =>
            eligibleBudgetIdSet.has(budgetId),
          )
        : [];

    startTransition(async () => {
      try {
        const payload = {
          amount: numericAmount,

          type: transactionType,

          categoryId,

          note: note.trim(),

          date: transactionDate,

          tagIds: selectedTags,

          excludedBudgetIds: validExcludedBudgetIds,
        };

        if (transactionToEdit) {
          await updateTransaction(walletId, transactionToEdit.id, payload);
        } else {
          await createTransaction(walletId, payload);
        }

        onClose();
      } catch (error) {
        console.error("Chyba při ukládání transakce:", error);

        alert(
          error instanceof Error && error.message
            ? error.message
            : "Při ukládání transakce došlo k chybě.",
        );
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-lg flex-col gap-8"
      >
        <div className="flex flex-col items-center gap-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                {transactionToEdit ? "Upravit transakci" : "Nová transakce"}
              </h2>

              <p className="mt-0.5 text-sm font-bold text-foreground-muted">
                Datum · {transactionDateLabel}
              </p>
            </div>
          </div>

          <div className="flex w-full rounded-3xl bg-surface-subtle p-1">
            <TypeButton
              label="Výdaj"
              type="expense"
              active={transactionType === "expense"}
              onClick={() => changeTransactionType("expense")}
            />

            <TypeButton
              label="Příjem"
              type="income"
              active={transactionType === "income"}
              onClick={() => changeTransactionType("income")}
            />
          </div>
        </div>

        <Field label="Částka" htmlFor="amount">
          <span className="mr-3 text-3xl font-black text-foreground-muted">
            Kč
          </span>

          <input
            id="amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            required
            className="
              w-full
              bg-transparent
              text-right text-3xl
              font-black
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
          />
        </Field>

        <Field label="Datum" htmlFor="transaction-date">
          <input
            id="transaction-date"
            type="date"
            value={transactionDate}
            onChange={(event) => changeTransactionDate(event.target.value)}
            required
            className="
              w-full
              bg-transparent
              py-2
              font-semibold
              text-foreground
              outline-none
            "
          />
        </Field>

        <Field label="Kategorie" htmlFor="category">
          <TransactionCategoryPicker
            id="category"
            value={categoryId}
            options={availableCategories}
            onChange={changeCategory}
          />
        </Field>

        {currentArchivedCategory &&
          categoryId === currentArchivedCategory.value && (
            <p className="-mt-6 text-xs font-medium text-foreground-muted">
              Tato kategorie je archivovaná. U historické transakce ji můžete
              ponechat, ale nelze ji přiřadit nové transakci.
            </p>
          )}

        {transactionType === "expense" && eligibleBudgets.length > 0 && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-extrabold text-foreground-muted">
              Zahrnutí do rozpočtů
            </legend>

            <p className="text-sm font-semibold text-foreground-muted">
              Transakce se zahrnuje automaticky podle své kategorie.
            </p>

            <div className="flex flex-col gap-2">
              {eligibleBudgets.map((budget) => {
                const isIncluded = !excludedBudgetIds.includes(budget.id);

                return (
                  <button
                    key={budget.id}
                    type="button"
                    role="switch"
                    aria-checked={isIncluded}
                    onClick={() => toggleBudgetVisibility(budget.id)}
                    className={cn(
                      "flex items-center justify-between",
                      "rounded-3xl border px-4 py-3",
                      "text-left text-sm font-bold",
                      "transition-colors",

                      isIncluded
                        ? "border-primary/20 bg-primary-subtle text-primary"
                        : "border-border bg-surface-subtle text-foreground-muted",
                    )}
                  >
                    <span>{budget.label}</span>

                    <span>{isIncluded ? "Zahrnuto" : "Nezahrnuto"}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {visibleTags.length > 0 && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-extrabold text-foreground-muted">
              Štítky
            </legend>

            <div className="flex flex-wrap gap-2">
              {visibleTags.map((tag) => {
                const isSelected = selectedTags.includes(tag.id);

                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleTag(tag.id)}
                    title={
                      tag.archived
                        ? "Archivovaný štítek – kliknutím jej odeberete"
                        : undefined
                    }
                    className={cn(
                      "flex flex-col items-start gap-1",
                      "rounded-2xl p-1.5",
                      "transition-[opacity,transform,box-shadow]",
                      "focus-visible:outline-none",
                      "focus-visible:ring-2",
                      "focus-visible:ring-focus-ring",

                      isSelected
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                        : "opacity-70 hover:opacity-100",

                      tag.archived && "opacity-70",
                    )}
                  >
                    <TagBadge
                      label={tag.label}
                      color={tag.color}
                      archived={tag.archived}
                    />
                    
                    {tag.archived && (
                      <span
                        className="
            px-2
            text-[9px] font-black
            uppercase tracking-wider
            text-foreground-muted
          "
                      >
                        Archivováno
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <Field label="Poznámka (volitelné)" htmlFor="note">
          <textarea
            id="note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="Např. oběd s kolegy..."
            className="
              w-full resize-none
              bg-transparent
              py-2
              font-semibold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
          />
        </Field>

        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
              : transactionToEdit
                ? "Uložit změny"
                : "Uložit transakci"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TypeButton({
  label,
  type,
  active,
  onClick,
}: {
  label: string;
  type: TransactionType;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-1 rounded-3xl",
        "py-2.5",
        "text-sm font-black",
        "transition-[background-color,color,box-shadow]",

        !active &&
          "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

        active &&
          type === "expense" &&
          "bg-danger-subtle text-danger shadow-sm",

        active &&
          type === "income" &&
          "bg-success-subtle text-success shadow-sm",
      )}
    >
      {label}
    </button>
  );
}
