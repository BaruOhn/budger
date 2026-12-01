"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

import { ArrowLeft } from "lucide-react";

import { isDateOnlyString, localDateToDateOnly } from "@/lib/dateOnly";

import type {
  AddTransactionFormOptions,
  TransactionCategoryOption,
  CategorizedTransactionItem,
  TransactionType,
} from "../types";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import AmountInput from "@/components/ui/AmountInput";
import { Field } from "@/components/ui/Field";

import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";

import { createTransaction, updateTransaction } from "../actions";
import { budgetTracksCategory } from "@/features/budgets/budgetSpending";

import InlineAlert from "@/components/ui/InlineAlert";

import TransactionClassificationTrigger from "./TransactionClassificationTrigger";
import TransactionClassificationView from "./TransactionClassificationView";

interface TransactionFormErrors {
  amount?: string;
  category?: string;
  date?: string;
  form?: string;
}

type TransactionField = Exclude<keyof TransactionFormErrors, "form">;

type TransactionModalView = "form" | "classification";

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string;
  // Jen příjem nebo výdaj; vklad a výběr se upravují na stránce Spoření.
  transactionToEdit?: CategorizedTransactionItem | null;
}

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId,
  transactionToEdit,
}: AddTransactionModalProps) {
  const formId = useId();
  const titleId = useId();

  const classificationTriggerRef = useRef<HTMLButtonElement>(null);

  const classificationBackRef = useRef<HTMLButtonElement>(null);

  const [view, setView] = useState<TransactionModalView>("form");

  const [transactionType, setTransactionType] = useState<TransactionType>(
    () => transactionToEdit?.type ?? "expense",
  );

  const [amount, setAmount] = useState(() =>
    transactionToEdit ? formatAmountInput(transactionToEdit.rawAmount) : "",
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

  const [isPending, setIsPending] = useState(false);

  const [errors, setErrors] = useState<TransactionFormErrors>({});

  const clearFieldError = (field: TransactionField) => {
    setErrors((current) => {
      if (!current[field] && !current.form) {
        return current;
      }

      return { ...current, [field]: undefined, form: undefined };
    });
  };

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

  const selectedCategory = useMemo(
    () =>
      availableCategories.find((category) => category.value === categoryId) ??
      null,
    [availableCategories, categoryId],
  );

  const visibleTags = useMemo(
    () =>
      options.tags.filter(
        (tag) => !tag.archived || selectedTags.includes(tag.id),
      ),
    [options.tags, selectedTags],
  );

  const selectedTagOptions = useMemo(
    () => visibleTags.filter((tag) => selectedTags.includes(tag.id)),
    [visibleTags, selectedTags],
  );

  const transactionMonth = isDateOnlyString(transactionDate)
    ? transactionDate.slice(0, 7)
    : null;

  /*
   * Rozpočet je způsobilý k automatickému zahrnutí, když odpovídá
   * měsíci a sleduje kategorii (rozpočet bez kategorií sleduje všechny).
   */
  const eligibleBudgets = useMemo(() => {
    if (transactionType !== "expense" || !transactionMonth || !categoryId) {
      return [];
    }

    return options.budgets.filter(
      (budget) =>
        budget.month === transactionMonth &&
        budgetTracksCategory(budget.categoryIds, categoryId),
    );
  }, [options.budgets, transactionMonth, transactionType, categoryId]);

  const changeTransactionType = (type: TransactionType) => {
    if (type === transactionType) {
      return;
    }

    setErrors({});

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
    clearFieldError("date");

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
            budget.month === month &&
            budgetTracksCategory(budget.categoryIds, categoryId),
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
    clearFieldError("category");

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
            budget.month === month &&
            budgetTracksCategory(budget.categoryIds, value),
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

  const openClassification = () => {
    if (isPending) {
      return;
    }

    setView("classification");

    window.requestAnimationFrame(() => {
      classificationBackRef.current?.focus();
    });
  };

  const returnToForm = () => {
    setView("form");

    window.requestAnimationFrame(() => {
      classificationTriggerRef.current?.focus();
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const numericAmount = parseAmountInput(amount);

    const nextErrors: TransactionFormErrors = {};

    if (numericAmount === null) {
      nextErrors.amount = INVALID_AMOUNT_MESSAGE;
    } else if (numericAmount <= 0) {
      nextErrors.amount = "Zadejte částku vyšší než nula.";
    }

    if (!categoryId) {
      nextErrors.category = "Vyberte kategorii transakce.";
    }

    if (!isDateOnlyString(transactionDate)) {
      nextErrors.date = "Vyberte platné datum.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      const firstInvalidField = nextErrors.amount
        ? "amount"
        : nextErrors.date
          ? "transaction-date"
          : "transaction-classification";

      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidField)?.focus();
      });

      return;
    }

    // Částka už prošla kontrolou výše; podmínka je jen pro TypeScript.
    if (numericAmount === null) {
      return;
    }

    setErrors({});
    setIsPending(true);

    const eligibleBudgetIdSet = new Set(
      eligibleBudgets.map((budget) => budget.id),
    );

    const validExcludedBudgetIds =
      transactionType === "expense"
        ? excludedBudgetIds.filter((budgetId) =>
            eligibleBudgetIdSet.has(budgetId),
          )
        : [];

    const payload = {
      amount: numericAmount,
      type: transactionType,
      categoryId,
      note: note.trim(),
      date: transactionDate,
      tagIds: selectedTags,
      excludedBudgetIds: validExcludedBudgetIds,
    };

    const result = transactionToEdit
      ? await updateTransaction(walletId, transactionToEdit.id, payload)
      : await createTransaction(walletId, payload);

    setIsPending(false);

    if (!result.ok) {
      setErrors({ form: result.error });

      return;
    }

    onClose();
  };

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setView("form");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      ariaLabelledBy={titleId}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      header={
        view === "form" ? (
          <div className="space-y-5">
            <div className="pr-12 text-center">
              <h2
                id={titleId}
                className="text-2xl font-black tracking-tight text-foreground"
              >
                {transactionToEdit ? "Upravit transakci" : "Nová transakce"}
              </h2>
            </div>

            <div className="flex w-full rounded-3xl bg-surface-subtle p-1">
              <TypeButton
                label="Výdaj"
                type="expense"
                active={transactionType === "expense"}
                disabled={isPending}
                onClick={() => changeTransactionType("expense")}
              />

              <TypeButton
                label="Příjem"
                type="income"
                active={transactionType === "income"}
                disabled={isPending}
                onClick={() => changeTransactionType("income")}
              />
            </div>
          </div>
        ) : (
          <div className="relative flex min-h-10 items-center justify-center px-12">
            <button
              ref={classificationBackRef}
              type="button"
              onClick={returnToForm}
              aria-label="Zpět do formuláře transakce"
              className="
          absolute left-0
          flex size-10
          items-center justify-center
          rounded-full
          text-foreground-muted
          transition-colors
          hover:bg-surface-hover
          hover:text-foreground
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-inset
          focus-visible:ring-focus-ring
        "
            >
              <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
            </button>

            <h2
              id={titleId}
              className="
          text-xl font-black
          tracking-tight
          text-foreground
        "
            >
              Kategorie a štítky
            </h2>
          </div>
        )
      }
      footer={
        /*
         * Různé key zajistí, že React tlačítka nezamění. Bez nich by
         * „Hotovo“ během kliknutí změnil type na submit a odeslal formulář.
         */
        view === "form" ? (
          <Button
            key="submit"
            variant="primary"
            size="lg"
            type="submit"
            form={formId}
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
              : transactionToEdit
                ? "Uložit změny"
                : "Uložit transakci"}
          </Button>
        ) : (
          <Button
            key="done"
            variant="primary"
            size="lg"
            type="button"
            disabled={!categoryId}
            onClick={returnToForm}
            className="h-16 w-full text-lg"
          >
            Hotovo
          </Button>
        )
      }
    >
      {view === "form" ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="
      flex min-w-0 w-full
      flex-col gap-6
    "
        >
          {errors.form && (
            <InlineAlert tone="danger" title="Transakci se nepodařilo uložit">
              {errors.form}
            </InlineAlert>
          )}

          <Field label="Částka" htmlFor="amount" required error={errors.amount}>
            <span className="mr-3 text-3xl font-black text-foreground-muted">
              Kč
            </span>

            <AmountInput
              id="amount"
              disabled={isPending}
              data-autofocus
              value={amount}
              onValueChange={(value) => {
                setAmount(value);
                clearFieldError("amount");
              }}
              required
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? "amount-error" : undefined}
              className="text-3xl"
            />
          </Field>

          <Field
            label="Datum"
            htmlFor="transaction-date"
            required
            error={errors.date}
          >
            <input
              id="transaction-date"
              disabled={isPending}
              type="date"
              value={transactionDate}
              onChange={(event) => changeTransactionDate(event.target.value)}
              required
              aria-invalid={Boolean(errors.date)}
              aria-describedby={
                errors.date ? "transaction-date-error" : undefined
              }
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

          <Field
            label="Kategorie a štítky"
            htmlFor="transaction-classification"
            required
            error={errors.category}
          >
            <TransactionClassificationTrigger
              ref={classificationTriggerRef}
              id="transaction-classification"
              category={selectedCategory}
              tags={selectedTagOptions}
              disabled={isPending}
              ariaDescribedBy={
                errors.category ? "transaction-classification-error" : undefined
              }
              onOpen={openClassification}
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
            <fieldset disabled={isPending} className="space-y-3">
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

          <Field label="Poznámka (volitelné)" htmlFor="note">
            <textarea
              id="note"
              disabled={isPending}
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
        </form>
      ) : (
        <TransactionClassificationView
          categories={availableCategories}
          categoryId={categoryId}
          tags={visibleTags}
          selectedTagIds={selectedTags}
          onCategoryChange={changeCategory}
          onTagToggle={toggleTag}
        />
      )}
    </Modal>
  );
}

function TypeButton({
  label,
  type,
  active,
  disabled,
  onClick,
}: {
  label: string;
  type: TransactionType;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex-1 rounded-3xl",
        "py-2.5",
        "text-sm font-black",
        "transition-[background-color,color,box-shadow]",
        "disabled:cursor-not-allowed",
        "disabled:opacity-60",

        !active &&
          "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

        // Výdaj běžnou barvou, zelená jen pro příjem (rozhodnutí 19).
        active && type === "expense" && "bg-surface text-foreground shadow-sm",

        active &&
          type === "income" &&
          "bg-success-subtle text-success shadow-sm",
      )}
    >
      {label}
    </button>
  );
}
