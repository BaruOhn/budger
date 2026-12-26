"use client";

import { useId, useMemo, useState, type SubmitEvent } from "react";

import Modal from "@/components/modals/Modal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Calendar from "@/components/ui/Calendar";
import Field from "@/components/ui/Field";
import {
  FIELD_HINT_CLASS,
  FIELD_LABEL_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/field-control";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import TextArea from "@/components/ui/form/TextArea";
import InlineAlert from "@/components/ui/InlineAlert";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Switch from "@/components/ui/Switch";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import { getNoCategoryMessage } from "@/features/categories/no-category-message";
import TagOptionList from "@/features/tags/components/TagOptionList";
import {
  formatAmountInput,
  parseAmountInput,
  positiveAmountError,
} from "@/lib/amount";
import { isDateOnlyString, localDateToDateOnly } from "@/lib/date-only";
import {
  getTransactionDateBounds,
  isTransactionDateInRange,
  TRANSACTION_DATE_RANGE_MESSAGE,
} from "@/lib/transaction-date";
import { cn } from "@/lib/utils";

import { createTransaction, updateTransaction } from "../actions";
import { NOTE_MAX_LENGTH } from "../constants";
import { findEligibleBudgets } from "../eligible-budgets";
import type {
  AddTransactionFormOptions,
  CategorizedTransactionItem,
  TransactionCategoryOption,
  TransactionType,
} from "../types";

interface TransactionFormErrors {
  amount?: string;
  category?: string;
  date?: string;
}

type TransactionField = keyof TransactionFormErrors;

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string;
  // Jen příjem nebo výdaj; vklad a výběr mají okno pohybu spoření.
  transactionToEdit?: CategorizedTransactionItem | null;
  onDelete?: () => void;
}

/**
 * Vykreslí okno nové transakce, nebo úpravy příjmu či výdaje.
 *
 * Kategorii, štítky a datum vybírá uživatel v dílčích pohledech okna. Výdaj
 * navíc ukáže rozpočty, do kterých se započítá, s vypínačem pro výjimku.
 */
export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId,
  transactionToEdit,
  onDelete,
}: AddTransactionModalProps) {
  const formId = useId();
  const subView = useSubView<"category" | "tags" | "date">();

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
  const dateBounds = useMemo(() => getTransactionDateBounds(), []);
  const [selectedTags, setSelectedTags] = useState<string[]>(() => [
    ...(transactionToEdit?.tagIds ?? []),
  ]);
  const [excludedBudgetIds, setExcludedBudgetIds] = useState<string[]>(() => [
    ...(transactionToEdit?.excludedBudgetIds ?? []),
  ]);
  const { run, isPending, error, setError } = useServerAction();
  const [errors, setErrors] = useState<TransactionFormErrors>({});

  const clearFieldError = (field: TransactionField) => {
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current,
    );
    setError(null);
  };

  // Archivovanou kategorii ukážeme, jen když ji upravovaná transakce má.
  const currentArchivedCategory =
    useMemo<TransactionCategoryOption | null>(() => {
      if (
        !transactionToEdit ||
        options.categories.some(
          (category) => category.value === transactionToEdit.categoryId,
        )
      ) {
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

    // Jakmile uživatel zvolí jinou kategorii, archivovaná ze seznamu zmizí.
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

  const selectedCategory =
    availableCategories.find((category) => category.value === categoryId) ??
    null;

  // Archivovaný štítek jde jen odebrat, proto ho nabízíme jen vybraný.
  const visibleTags = useMemo(
    () =>
      options.tags.filter(
        (tag) => !tag.archived || selectedTags.includes(tag.id),
      ),
    [options.tags, selectedTags],
  );

  const selectedTagOptions = visibleTags.filter((tag) =>
    selectedTags.includes(tag.id),
  );

  const eligibleBudgets = useMemo(
    () =>
      findEligibleBudgets(options.budgets, {
        type: transactionType,
        date: transactionDate,
        categoryId,
      }),
    [options.budgets, transactionType, transactionDate, categoryId],
  );

  /*
   * Výjimku z rozpočtu necháme, jen když do něj transakce po změně data
   * nebo kategorie pořád patří. Jinak by se přenesla k jinému rozpočtu.
   */
  const keepValidExclusions = (next: { date: string; categoryId: string }) => {
    const validIds = new Set(
      findEligibleBudgets(options.budgets, {
        type: transactionType,
        ...next,
      }).map((budget) => budget.id),
    );

    setExcludedBudgetIds((current) => current.filter((id) => validIds.has(id)));
  };

  const changeTransactionType = (type: TransactionType) => {
    if (type === transactionType) {
      return;
    }

    setErrors({});
    setError(null);
    setTransactionType(type);
    // Kategorie a výjimky z rozpočtů patří k předchozímu typu.
    setCategoryId("");
    setExcludedBudgetIds([]);
  };

  const pickDate = (value: string) => {
    clearFieldError("date");
    setTransactionDate(value);
    keepValidExclusions({ date: value, categoryId });
    subView.back();
  };

  const pickCategory = (value: string) => {
    clearFieldError("category");
    setCategoryId(value);
    keepValidExclusions({ date: transactionDate, categoryId: value });
    subView.back();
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

  const openSubView = (next: "category" | "tags" | "date") => {
    if (!isPending) {
      subView.open(next);
    }
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const numericAmount = parseAmountInput(amount);
    const nextErrors: TransactionFormErrors = {};

    const amountError = positiveAmountError(numericAmount);

    if (amountError) {
      nextErrors.amount = amountError;
    }

    if (!categoryId) {
      nextErrors.category = "Vyber kategorii transakce.";
    }

    if (!isDateOnlyString(transactionDate)) {
      nextErrors.date = "Vyber platné datum.";
    } else if (!isTransactionDateInRange(transactionDate)) {
      nextErrors.date = TRANSACTION_DATE_RANGE_MESSAGE;
    }

    if (numericAmount === null || Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      const firstInvalidField = nextErrors.amount
        ? "amount"
        : nextErrors.date
          ? "transaction-date"
          : "transaction-category";

      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidField)?.focus();
      });

      return;
    }

    setErrors({});
    const eligibleIds = new Set(eligibleBudgets.map((budget) => budget.id));

    const payload = {
      amount: numericAmount,
      type: transactionType,
      categoryId,
      note: note.trim(),
      date: transactionDate,
      tagIds: selectedTags,
      excludedBudgetIds: excludedBudgetIds.filter((id) => eligibleIds.has(id)),
    };

    void run(
      () =>
        transactionToEdit
          ? updateTransaction(walletId, transactionToEdit.id, payload)
          : createTransaction(walletId, payload),
      { onSuccess: onClose },
    );
  };

  const handleClose = () => {
    if (isPending) {
      return;
    }

    subView.reset();
    onClose();
  };

  const isDirty = useIsDirty({
    transactionType,
    amount,
    categoryId,
    note,
    transactionDate,
    selectedTags,
    excludedBudgetIds,
  });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: transactionToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      busy={isPending}
      title={
        subView.view === "category"
          ? "Vybrat kategorii"
          : subView.view === "tags"
            ? "Vybrat štítky"
            : subView.view === "date"
              ? "Vybrat datum"
              : transactionToEdit
                ? "Upravit transakci"
                : "Nová transakce"
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře transakce"
      backButtonRef={subView.backButtonRef}
      // Datum těsně pod nadpisem šetří místo samostatného pole.
      subtitle={
        subView.isForm && (
          <HeaderDatePicker
            id="transaction-date"
            value={transactionDate}
            onOpen={() => openSubView("date")}
            disabled={isPending}
            error={errors.date}
          />
        )
      }
      header={
        subView.isForm && (
          <SegmentedControl
            ariaLabel="Typ transakce"
            fullWidth
            disabled={isPending}
            value={transactionType}
            onChange={changeTransactionType}
            options={TRANSACTION_TYPE_OPTIONS}
          />
        )
      }
      footer={
        subView.isForm ? (
          <Button
            key="submit"
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending}
          >
            {isPending
              ? "Ukládám…"
              : transactionToEdit
                ? "Uložit změny"
                : "Uložit transakci"}
          </Button>
        ) : subView.view === "tags" ? (
          <Button
            key="done"
            variant="primary"
            size="xl"
            type="button"
            onClick={subView.back}
          >
            Hotovo
          </Button>
        ) : undefined
      }
    >
      {subView.isForm ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex w-full min-w-0 flex-col gap-6"
        >
          {error && (
            <InlineAlert tone="danger" title="Transakci se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}

          <Field label="Částka" htmlFor="amount" required error={errors.amount}>
            <MoneyInput
              negative={transactionType === "expense"}
              disabled={isPending}
              data-autofocus
              value={amount}
              onValueChange={(value) => {
                setAmount(value);
                clearFieldError("amount");
              }}
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Kategorie"
              htmlFor="transaction-category"
              required
              error={errors.category}
            >
              <PickerTile
                disabled={isPending}
                onOpen={() => openSubView("category")}
                leading={
                  selectedCategory && (
                    <CategoryIcon
                      icon={selectedCategory.icon}
                      color={selectedCategory.color}
                      size={32}
                    />
                  )
                }
              >
                {selectedCategory?.label ?? "Vybrat"}
              </PickerTile>
            </Field>

            <Field label="Štítky (volitelné)" htmlFor="transaction-tags">
              <PickerTile
                disabled={isPending}
                onOpen={() => openSubView("tags")}
              >
                {selectedTagOptions.length === 0
                  ? "Bez štítků"
                  : selectedTagOptions.length === 1
                    ? selectedTagOptions[0].label
                    : `${selectedTagOptions[0].label} +${selectedTagOptions.length - 1}`}
              </PickerTile>
            </Field>
          </div>

          {currentArchivedCategory &&
            categoryId === currentArchivedCategory.value && (
              <p className={cn(TEXT.caption, "-mt-6")}>
                Tato kategorie je archivovaná. U historické transakce ji můžeš
                ponechat, ale nelze ji přiřadit nové transakci.
              </p>
            )}

          {eligibleBudgets.length > 0 && (
            <fieldset disabled={isPending} className="space-y-3">
              <legend className={FIELD_LABEL_CLASS}>
                Zahrnutí do rozpočtů
              </legend>

              <p className={FIELD_HINT_CLASS}>
                Transakce se počítá do těchto rozpočtů. Když do některého
                nepatří, vypni ji.
              </p>

              <div className="flex flex-col gap-2">
                {eligibleBudgets.map((budget) => (
                  <div
                    key={budget.id}
                    className="flex min-h-16 items-center justify-between gap-4 rounded-surface bg-surface-subtle px-4 py-2"
                  >
                    <span
                      id={`budget-include-${budget.id}`}
                      className={FIELD_VALUE_CLASS}
                    >
                      {budget.label}
                    </span>

                    <Switch
                      checked={!excludedBudgetIds.includes(budget.id)}
                      onChange={() => toggleBudgetVisibility(budget.id)}
                      ariaLabelledBy={`budget-include-${budget.id}`}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <Field
            label="Poznámka (volitelné)"
            htmlFor="note"
            description={`${note.length}/${NOTE_MAX_LENGTH} znaků`}
          >
            <TextArea
              disabled={isPending}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={NOTE_MAX_LENGTH}
              rows={2}
              placeholder="Např. oběd s kolegy…"
            />
          </Field>
        </form>
      ) : subView.view === "date" ? (
        <Calendar
          value={transactionDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onSelect={pickDate}
        />
      ) : subView.view === "category" ? (
        <CategoryOptionList
          ariaLabel="Kategorie transakce"
          categories={availableCategories}
          value={categoryId}
          onChange={pickCategory}
          emptyDescription={getNoCategoryMessage(transactionType)}
        />
      ) : (
        <TagOptionList
          tags={visibleTags}
          selectedIds={selectedTags}
          onToggle={toggleTag}
        />
      )}
    </Modal>
  );
}
