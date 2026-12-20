"use client";

import { useId, useMemo, useState, type FormEvent } from "react";

import { isDateOnlyString, localDateToDateOnly } from "@/lib/date-only";

import type {
  AddTransactionFormOptions,
  TransactionCategoryOption,
  CategorizedTransactionItem,
  TransactionType,
} from "../types";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import {
  FIELD_HINT_CLASS,
  FIELD_LABEL_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/field-control";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import TextArea from "@/components/ui/form/TextArea";
import Calendar from "@/components/ui/Calendar";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import PickerTile from "@/components/ui/form/PickerTile";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import { getNoCategoryMessage } from "@/features/categories/no-category-message";
import TagOptionList from "@/features/tags/components/TagOptionList";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import Switch from "@/components/ui/Switch";

import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";

import { createTransaction, updateTransaction } from "../actions";
import { budgetTracksCategory } from "@/features/budgets/budget-spending";

import InlineAlert from "@/components/ui/InlineAlert";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

interface TransactionFormErrors {
  amount?: string;
  category?: string;
  date?: string;
  form?: string;
}

type TransactionField = Exclude<keyof TransactionFormErrors, "form">;

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string;
  // Jen příjem nebo výdaj; vklad a výběr mají okno pohybu spoření.
  transactionToEdit?: CategorizedTransactionItem | null;

  // Smazat v patičce okna úpravy (rozhodnutí 27).
  onDelete?: () => void;
}

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId,
  transactionToEdit,
  onDelete,
}: AddTransactionModalProps) {
  const formId = useId();
  // Kategorie a štítky ve vlastních dílčích pohledech (rozhodnutí 25).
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

  const openSubView = (next: "category" | "tags" | "date") => {
    if (!isPending) {
      subView.open(next);
    }
  };

  // Den v kalendáři – po výběru se okno vrátí do formuláře.
  const pickDate = (value: string) => {
    changeTransactionDate(value);

    subView.back();
  };

  // Kategorie je jedna – po výběru se okno samo vrátí do formuláře.
  const pickCategory = (value: string) => {
    changeCategory(value);

    subView.back();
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
      nextErrors.amount = "Zadej částku vyšší než nula.";
    }

    if (!categoryId) {
      nextErrors.category = "Vyber kategorii transakce.";
    }

    if (!isDateOnlyString(transactionDate)) {
      nextErrors.date = "Vyber platné datum.";
    }

    if (Object.keys(nextErrors).length > 0) {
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

    subView.reset();
    onClose();
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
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
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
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
      // Datum těsně pod nadpisem místo samostatného pole (MOD1b).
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
        /*
         * Různé key zajistí, že React tlačítka nezamění. Bez nich by
         * „Hotovo“ během kliknutí změnil type na submit a odeslal formulář.
         */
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

          {/* Kategorie a štítky vedle sebe, každý s vlastním výběrem. */}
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

          {transactionType === "expense" && eligibleBudgets.length > 0 && (
            <fieldset disabled={isPending} className="space-y-3">
              <legend className={FIELD_LABEL_CLASS}>
                Zahrnutí do rozpočtů
              </legend>

              <p className={FIELD_HINT_CLASS}>
                Transakce se počítá do těchto rozpočtů. Když do některého
                nepatří, vypni ji.
              </p>

              <div className="flex flex-col gap-2">
                {eligibleBudgets.map((budget) => {
                  const isIncluded = !excludedBudgetIds.includes(budget.id);

                  return (
                    // Řádek s vypínačem jako jinde v aplikaci (MOD1a).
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
                        checked={isIncluded}
                        onChange={() => toggleBudgetVisibility(budget.id)}
                        ariaLabelledBy={`budget-include-${budget.id}`}
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>
          )}

          <Field label="Poznámka (volitelné)" htmlFor="note">
            <TextArea
              disabled={isPending}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="Např. oběd s kolegy…"
            />
          </Field>
        </form>
      ) : subView.view === "date" ? (
        <Calendar value={transactionDate} onSelect={pickDate} />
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
