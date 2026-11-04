"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";

import { ArrowLeft, ChevronDown } from "lucide-react";

import Modal from "@/components/modals/Modal";

import { Button } from "@/components/ui/Button";

import { Field } from "@/components/ui/Field";

import InlineAlert from "@/components/ui/InlineAlert";

import { dateToDateOnlyInTimeZone, isDateOnlyString } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { cn } from "@/lib/utils";

import {
  createRecurringTransaction,
  updateRecurringTransaction,
} from "../actions";

import {
  MAX_RECURRING_TRANSACTION_NAME_LENGTH,
  RECURRENCE_FREQUENCY_OPTIONS,
} from "../constants";

import type {
  CategorySelectOption,
  RecurrenceFrequency,
  RecurringTransaction,
  RecurringTransactionType,
  SaveRecurringTransactionInput,
} from "../types";

import RecurringCategoryTrigger from "./RecurringCategoryTrigger";

import RecurringCategoryView from "./RecurringCategoryView";

interface RecurringModalProps {
  isOpen: boolean;
  onClose: () => void;

  item?: RecurringTransaction | null;

  walletId: string;

  categories: CategorySelectOption[];
}

interface RecurringFormErrors {
  name?: string;
  amount?: string;
  category?: string;
  nextDate?: string;
  endsAt?: string;
  form?: string;
}

type RecurringField = Exclude<keyof RecurringFormErrors, "form">;

type RecurringModalView = "form" | "category";

export default function RecurringModal({
  isOpen,
  onClose,
  item,
  walletId,
  categories,
}: RecurringModalProps) {
  const formId = useId();
  const titleId = useId();

  const categoryTriggerRef = useRef<HTMLButtonElement>(null);

  const categoryBackRef = useRef<HTMLButtonElement>(null);

  const [view, setView] = useState<RecurringModalView>("form");

  const isEditing = item !== null && item !== undefined;

  const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

  const defaultExpenseCategory = categories.find(
    (category) => category.type === "expense",
  );

  const [label, setLabel] = useState(item?.label ?? "");

  const [amount, setAmount] = useState(
    item ? Math.abs(item.amount).toString() : "",
  );

  const [type, setType] = useState<RecurringTransactionType>(
    item?.type ?? "expense",
  );

  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    item?.frequency ?? "monthly",
  );

  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? defaultExpenseCategory?.id ?? "",
  );

  const [nextDate, setNextDate] = useState(item?.nextDate ?? today);

  const [endsAt, setEndsAt] = useState(item?.endsAt ?? "");

  const [isPending, setIsPending] = useState(false);

  const [errors, setErrors] = useState<RecurringFormErrors>({});

  const scheduleChanged = Boolean(
    item && (frequency !== item.frequency || nextDate !== item.nextDate),
  );

  const minimumEndDate = item
    ? scheduleChanged && isDateOnlyString(nextDate)
      ? nextDate
      : item.anchorDate
    : isDateOnlyString(nextDate)
      ? nextDate
      : undefined;

  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  );

  const selectedCategory = useMemo(
    () =>
      availableCategories.find((category) => category.id === categoryId) ??
      null,
    [availableCategories, categoryId],
  );

  const clearFieldError = (field: RecurringField) => {
    setErrors((current) => {
      if (!current[field] && !current.form) {
        return current;
      }

      return { ...current, [field]: undefined, form: undefined };
    });
  };

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    setView("form");
    onClose();
  };

  const changeType = (nextType: RecurringTransactionType) => {
    if (isPending || nextType === type) {
      return;
    }

    setErrors({});
    setType(nextType);

    const firstMatchingCategory = categories.find(
      (category) => category.type === nextType,
    );

    setCategoryId(firstMatchingCategory?.id ?? "");
  };

  const changeCategory = (nextCategoryId: string) => {
    clearFieldError("category");

    setCategoryId(nextCategoryId);
  };

  const openCategoryView = () => {
    if (isPending) {
      return;
    }

    setView("category");

    window.requestAnimationFrame(() => {
      categoryBackRef.current?.focus();
    });
  };

  const returnToForm = () => {
    setView("form");

    window.requestAnimationFrame(() => {
      categoryTriggerRef.current?.focus();
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const normalizedName = label.trim();

    const numericAmount = Number(amount);

    const nextErrors: RecurringFormErrors = {};

    if (!normalizedName) {
      nextErrors.name = "Zadejte název pravidelné platby.";
    } else if (normalizedName.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
      nextErrors.name = `Název může mít maximálně ${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků.`;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      nextErrors.amount = "Zadejte částku vyšší než nula.";
    }

    if (!categoryId) {
      nextErrors.category = "Vyberte kategorii pravidelné platby.";
    }

    const normalizedNextDate = isDateOnlyString(nextDate) ? nextDate : null;

    if (!normalizedNextDate) {
      nextErrors.nextDate = isEditing
        ? "Vyberte platné datum dalšího výskytu."
        : "Vyberte platné datum prvního výskytu.";
    }

    if (
      (!item || scheduleChanged) &&
      normalizedNextDate &&
      normalizedNextDate < today
    ) {
      nextErrors.nextDate = item
        ? "Nový harmonogram nemůže začínat v minulosti."
        : "První výskyt nemůže být v minulosti.";
    }

    const normalizedEndsAt = endsAt && isDateOnlyString(endsAt) ? endsAt : null;

    if (endsAt && !normalizedEndsAt) {
      nextErrors.endsAt = "Vyberte platné datum ukončení.";
    }

    const minimumEndDateForValidation = item
      ? scheduleChanged
        ? normalizedNextDate
        : item.anchorDate
      : normalizedNextDate;

    if (
      normalizedEndsAt &&
      minimumEndDateForValidation &&
      normalizedEndsAt < minimumEndDateForValidation
    ) {
      nextErrors.endsAt = item
        ? scheduleChanged
          ? "Datum ukončení nesmí být před novým dalším výskytem."
          : "Datum ukončení nesmí být před prvním výskytem plánu."
        : "Datum ukončení nesmí být před prvním výskytem.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      const firstInvalidField = nextErrors.name
        ? "r-label"
        : nextErrors.amount
          ? "r-amount"
          : nextErrors.category
            ? "r-category-selection"
            : nextErrors.nextDate
              ? "r-date"
              : "r-ends-at";

      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidField)?.focus();
      });

      return;
    }

    if (!normalizedNextDate) {
      return;
    }

    setErrors({});
    setIsPending(true);

    const payload: SaveRecurringTransactionInput = {
      name: normalizedName,
      amount: numericAmount,
      type,
      frequency,
      categoryId,
      nextDate: normalizedNextDate,
      endsAt: normalizedEndsAt,
    };

    const result = item
      ? await updateRecurringTransaction(walletId, item.id, payload)
      : await createRecurringTransaction(walletId, payload);

    setIsPending(false);

    if (!result.ok) {
      setErrors({ form: result.error });

      return;
    }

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
                className="
                  text-2xl font-black
                  tracking-tight
                  text-foreground
                "
              >
                {isEditing ? "Upravit platbu" : "Nová pravidelná platba"}
              </h2>

              <p className="mt-2 text-sm font-medium leading-relaxed text-foreground-muted">
                {isEditing
                  ? "Upravte údaje, interval a další výskyt platby."
                  : "Nastavte částku, interval a první výskyt platby."}
              </p>
            </div>

            <div className="flex rounded-3xl bg-surface-subtle p-1">
              {(["expense", "income"] as const).map((itemType) => {
                const isActive = type === itemType;

                return (
                  <button
                    key={itemType}
                    type="button"
                    disabled={isPending}
                    onClick={() => changeType(itemType)}
                    className={cn(
                      "flex-1 rounded-3xl py-2.5",
                      "text-sm font-black",
                      "transition-[background-color,color,box-shadow]",
                      "disabled:cursor-not-allowed",
                      "disabled:opacity-60",

                      !isActive &&
                        "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

                      isActive &&
                        itemType === "expense" &&
                        "bg-danger-subtle text-danger shadow-sm",

                      isActive &&
                        itemType === "income" &&
                        "bg-success-subtle text-success shadow-sm",
                    )}
                  >
                    {itemType === "expense" ? "Výdaj" : "Příjem"}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="relative flex min-h-10 items-center justify-center px-12">
            <button
              ref={categoryBackRef}
              type="button"
              onClick={returnToForm}
              aria-label="Zpět do formuláře pravidelné platby"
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
              Vybrat kategorii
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
              : isEditing
                ? "Uložit změny"
                : "Přidat pravidelnou platbu"}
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
            <InlineAlert
              tone="danger"
              title="Pravidelnou platbu se nepodařilo uložit"
            >
              {errors.form}
            </InlineAlert>
          )}

          <Field
            label="Název"
            htmlFor="r-label"
            required
            error={errors.name}
            description={`${label.length}/${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků`}
          >
            <input
              id="r-label"
              value={label}
              onChange={(event) => {
                setLabel(event.target.value);

                clearFieldError("name");
              }}
              disabled={isPending}
              maxLength={MAX_RECURRING_TRANSACTION_NAME_LENGTH}
              data-autofocus
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? "r-label-error" : "r-label-description"
              }
              className="
                w-full
                bg-transparent
                font-bold
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
              placeholder="Např. Nájem, Spotify..."
            />
          </Field>

          <Field
            label="Částka"
            htmlFor="r-amount"
            required
            error={errors.amount}
          >
            <span className="mr-3 text-xl font-black text-foreground-muted">
              Kč
            </span>

            <input
              id="r-amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);

                clearFieldError("amount");
              }}
              disabled={isPending}
              required
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? "r-amount-error" : undefined}
              className="
                w-full
                bg-transparent
                text-right text-xl
                font-black
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
              placeholder="0"
            />
          </Field>

          <Field
            label="Kategorie"
            htmlFor="r-category-selection"
            required
            error={errors.category}
          >
            <RecurringCategoryTrigger
              ref={categoryTriggerRef}
              id="r-category-selection"
              category={selectedCategory}
              disabled={isPending}
              ariaDescribedBy={
                errors.category ? "r-category-selection-error" : undefined
              }
              onOpen={openCategoryView}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Opakování" htmlFor="r-freq">
              <select
                id="r-freq"
                value={frequency}
                onChange={(event) => {
                  setFrequency(event.target.value as RecurrenceFrequency);

                  setErrors((current) => ({
                    ...current,
                    nextDate: undefined,
                    endsAt: undefined,
                    form: undefined,
                  }));
                }}
                disabled={isPending}
                className="
        w-full
        appearance-none
        bg-transparent
        pr-8
        font-bold
        text-foreground
        outline-none
        disabled:cursor-not-allowed
        disabled:opacity-60
      "
              >
                {RECURRENCE_FREQUENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={20}
                aria-hidden="true"
                className="
        pointer-events-none
        absolute right-4
        text-foreground-muted
      "
              />
            </Field>

            <Field
              label={isEditing ? "Další výskyt" : "První výskyt"}
              htmlFor="r-date"
              required
              error={errors.nextDate}
            >
              <input
                id="r-date"
                type="date"
                min={isEditing ? undefined : today}
                value={nextDate}
                onChange={(event) => {
                  setNextDate(event.target.value);

                  clearFieldError("nextDate");

                  setErrors((current) => ({
                    ...current,
                    endsAt: undefined,
                    form: undefined,
                  }));
                }}
                disabled={isPending}
                required
                aria-invalid={Boolean(errors.nextDate)}
                aria-describedby={errors.nextDate ? "r-date-error" : undefined}
                className="
        w-full
        bg-transparent
        font-bold
        text-foreground
        outline-none
        disabled:cursor-not-allowed
        disabled:opacity-60
      "
              />
            </Field>
          </div>

          <Field
            label="Datum ukončení (volitelné)"
            htmlFor="r-ends-at"
            error={errors.endsAt}
          >
            <input
              id="r-ends-at"
              type="date"
              min={minimumEndDate}
              value={endsAt}
              onChange={(event) => {
                setEndsAt(event.target.value);

                clearFieldError("endsAt");
              }}
              disabled={isPending}
              aria-invalid={Boolean(errors.endsAt)}
              aria-describedby={errors.endsAt ? "r-ends-at-error" : undefined}
              className="
                w-full
                bg-transparent
                font-bold
                text-foreground
                outline-none
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            />
          </Field>
        </form>
      ) : (
        <RecurringCategoryView
          categories={availableCategories}
          value={categoryId}
          onChange={changeCategory}
        />
      )}
    </Modal>
  );
}
