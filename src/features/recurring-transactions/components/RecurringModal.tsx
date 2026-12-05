"use client";

import { useId, useMemo, useState, type FormEvent } from "react";

import { CalendarDays, Pause, Play, Repeat } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import Calendar from "@/components/ui/Calendar";
import PickerTile from "@/components/ui/form/PickerTile";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import TagOptionList from "@/features/tags/components/TagOptionList";
import type { TransactionTagOption } from "@/features/transactions/types";

import { Button } from "@/components/ui/Button";

import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import OptionList from "@/components/ui/OptionList";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transactionTypeOptions";

import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";

import InlineAlert from "@/components/ui/InlineAlert";

import { formatDateOnlyLabel } from "@/lib/dateLabel";
import { dateToDateOnlyInTimeZone, isDateOnlyString } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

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
  TransactionType,
  SaveRecurringTransactionInput,
} from "../types";

interface RecurringModalProps {
  isOpen: boolean;
  onClose: () => void;

  item?: RecurringTransaction | null;

  walletId: string;

  categories: CategorySelectOption[];

  // Štítky peněženky (archivované jen ty, které plán už má).
  tags: TransactionTagOption[];

  /*
   * Akce s uloženou platbou v patičce okna úpravy (rozhodnutí 27):
   * pozastavení nebo obnovení podle stavu a odstranění.
   */
  onPause?: () => void;
  onResume?: () => void;
  onDelete?: () => void;
  actionPending?: boolean;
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

export default function RecurringModal({
  isOpen,
  onClose,
  item,
  walletId,
  categories,
  tags,
  onPause,
  onResume,
  onDelete,
  actionPending = false,
}: RecurringModalProps) {
  const formId = useId();
  // Kategorie ve vlastním dílčím pohledu (rozhodnutí 25).
  const subView = useSubView<
    "category" | "tags" | "frequency" | "nextDate" | "endsAt"
  >();

  const isEditing = item !== null && item !== undefined;

  const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

  const defaultExpenseCategory = categories.find(
    (category) => category.type === "expense",
  );

  const [label, setLabel] = useState(item?.label ?? "");

  const [amount, setAmount] = useState(
    item ? formatAmountInput(Math.abs(item.amount)) : "",
  );

  const [type, setType] = useState<TransactionType>(item?.type ?? "expense");

  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    item?.frequency ?? "monthly",
  );

  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? defaultExpenseCategory?.id ?? "",
  );

  const [nextDate, setNextDate] = useState(item?.nextDate ?? today);

  const [endsAt, setEndsAt] = useState(item?.endsAt ?? "");

  const [selectedTags, setSelectedTags] = useState<string[]>(() => [
    ...(item?.tagIds ?? []),
  ]);

  // Archivovaný štítek jen u plánu, který ho už má (jako u transakce).
  const visibleTags = tags.filter(
    (tag) => !tag.archived || selectedTags.includes(tag.id),
  );

  const selectedTagOptions = visibleTags.filter((tag) =>
    selectedTags.includes(tag.id),
  );

  const toggleTag = (tagId: string) => {
    setSelectedTags((current) =>
      current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId],
    );
  };

  const frequencyLabel =
    RECURRENCE_FREQUENCY_OPTIONS.find((option) => option.value === frequency)
      ?.label ?? "";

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
    subView.reset();
    onClose();
  };

  const changeType = (nextType: TransactionType) => {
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
    if (!isPending) {
      subView.open("category");
    }
  };

  // Po výběru kategorie se okno samo vrátí do formuláře.
  const pickCategory = (nextCategoryId: string) => {
    changeCategory(nextCategoryId);

    subView.back();
  };

  // Štítky a opakování ve vlastním dílčím pohledu (rozhodnutí 25).
  const openPickerView = (view: "tags" | "frequency") => {
    if (!isPending) {
      subView.open(view);
    }
  };

  // Opakování je jedno – po výběru se okno vrátí do formuláře.
  const pickFrequency = (value: RecurrenceFrequency) => {
    setFrequency(value);

    setErrors((current) => ({
      ...current,
      nextDate: undefined,
      endsAt: undefined,
      form: undefined,
    }));

    subView.back();
  };

  // Data se vybírají v kalendáři v dílčím pohledu okna (MOD1g).
  const openDateView = (view: "nextDate" | "endsAt") => {
    if (!isPending) {
      subView.open(view);
    }
  };

  const pickNextDate = (value: string) => {
    setNextDate(value);

    clearFieldError("nextDate");

    setErrors((current) => ({
      ...current,
      endsAt: undefined,
      form: undefined,
    }));

    subView.back();
  };

  // Prázdný řetězec = bez data ukončení.
  const pickEndsAt = (value: string) => {
    setEndsAt(value);

    clearFieldError("endsAt");

    subView.back();
  };

  // Seznam kategorií ve tvaru společného výběru (CategoryOptionList).
  const categoryOptions = useMemo(
    () =>
      availableCategories.map((category) => ({
        value: category.id,
        label: category.name,
        icon: category.icon,
        color: category.color,
      })),
    [availableCategories],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const normalizedName = label.trim();

    const numericAmount = parseAmountInput(amount);

    const nextErrors: RecurringFormErrors = {};

    if (!normalizedName) {
      nextErrors.name = "Zadej název pravidelné platby.";
    } else if (normalizedName.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
      nextErrors.name = `Název může mít maximálně ${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků.`;
    }

    if (numericAmount === null) {
      nextErrors.amount = INVALID_AMOUNT_MESSAGE;
    } else if (numericAmount <= 0) {
      nextErrors.amount = "Zadej částku vyšší než nula.";
    }

    if (!categoryId) {
      nextErrors.category = "Vyber kategorii pravidelné platby.";
    }

    const normalizedNextDate = isDateOnlyString(nextDate) ? nextDate : null;

    if (!normalizedNextDate) {
      nextErrors.nextDate = isEditing
        ? "Vyber platné datum dalšího výskytu."
        : "Vyber platné datum prvního výskytu.";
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
      nextErrors.endsAt = "Vyber platné datum ukončení.";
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
            ? "r-category"
            : nextErrors.nextDate
              ? "r-date"
              : "r-ends-at";

      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidField)?.focus();
      });

      return;
    }

    // Obě hodnoty už prošly kontrolou výše; podmínka je jen pro TypeScript.
    if (!normalizedNextDate || numericAmount === null) {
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
      tagIds: selectedTags,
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

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({
    label,
    amount,
    type,
    frequency,
    categoryId,
    nextDate,
    endsAt,
    selectedTags,
  });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        actions:
          item?.status === "ACTIVE" && onPause
            ? [{ label: "Pozastavit", icon: Pause, onClick: onPause }]
            : item?.status === "PAUSED" && onResume
              ? [{ label: "Obnovit", icon: Play, onClick: onResume }]
              : [],
        onDelete: item ? onDelete : undefined,
        deleteLabel: "Odstranit",
        disabled: isPending || actionPending,
      })}
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.isForm
          ? isEditing
            ? "Upravit platbu"
            : "Nová pravidelná platba"
          : subView.view === "category"
            ? "Vybrat kategorii"
            : subView.view === "tags"
              ? "Vybrat štítky"
              : subView.view === "frequency"
                ? "Opakování"
                : "Vybrat datum"
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře pravidelné platby"
      backButtonRef={subView.backButtonRef}
      header={
        subView.isForm && (
          <SegmentedControl
            ariaLabel="Typ platby"
            fullWidth
            disabled={isPending}
            value={type}
            onChange={changeType}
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
            size="lg"
            type="submit"
            form={formId}
            disabled={isPending || actionPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
              : isEditing
                ? "Uložit změny"
                : "Přidat pravidelnou platbu"}
          </Button>
        ) : subView.view === "tags" ? (
          <Button
            key="done"
            variant="primary"
            size="lg"
            type="button"
            onClick={subView.back}
            className="h-16 w-full text-lg"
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
            <TextInput
              value={label}
              onChange={(event) => {
                setLabel(event.target.value);

                clearFieldError("name");
              }}
              disabled={isPending}
              maxLength={MAX_RECURRING_TRANSACTION_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Nájem, Spotify..."
            />
          </Field>

          <Field
            label="Částka"
            htmlFor="r-amount"
            required
            error={errors.amount}
          >
            <MoneyInput
              negative={type === "expense"}
              value={amount}
              onValueChange={(value) => {
                setAmount(value);

                clearFieldError("amount");
              }}
              disabled={isPending}
              required
            />
          </Field>

          {/*
           * Rozložení (rozhodnutí 25 a 28): Kategorie | Štítky, Opakování
           * | Další výskyt, Datum ukončení přes celou šířku.
           */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Kategorie"
              htmlFor="r-category"
              required
              error={errors.category}
            >
              <PickerTile
                disabled={isPending}
                onOpen={openCategoryView}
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
                {selectedCategory?.name ?? "Vybrat kategorii"}
              </PickerTile>
            </Field>

            <Field label="Štítky (volitelné)" htmlFor="r-tags">
              <PickerTile
                disabled={isPending}
                onOpen={() => openPickerView("tags")}
              >
                {selectedTagOptions.length === 0
                  ? "Bez štítků"
                  : selectedTagOptions.length === 1
                    ? selectedTagOptions[0].label
                    : `${selectedTagOptions[0].label} +${selectedTagOptions.length - 1}`}
              </PickerTile>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Opakování" htmlFor="r-freq">
              <PickerTile
                disabled={isPending}
                onOpen={() => openPickerView("frequency")}
                leading={<Repeat size={22} aria-hidden="true" />}
              >
                {frequencyLabel}
              </PickerTile>
            </Field>

            <Field
              label={isEditing ? "Další výskyt" : "První výskyt"}
              htmlFor="r-date"
              required
              error={errors.nextDate}
            >
              <PickerTile
                disabled={isPending}
                onOpen={() => openDateView("nextDate")}
                leading={<CalendarDays size={22} aria-hidden="true" />}
              >
                {formatDateOnlyLabel(nextDate, today)}
              </PickerTile>
            </Field>
          </div>

          <Field
            label="Datum ukončení (volitelné)"
            htmlFor="r-ends-at"
            error={errors.endsAt}
          >
            <PickerTile
              disabled={isPending}
              onOpen={() => openDateView("endsAt")}
              leading={<CalendarDays size={22} aria-hidden="true" />}
            >
              {endsAt ? formatDateOnlyLabel(endsAt, today) : "Bez ukončení"}
            </PickerTile>
          </Field>
        </form>
      ) : subView.view === "tags" ? (
        <TagOptionList
          tags={visibleTags}
          selectedIds={selectedTags}
          onToggle={toggleTag}
        />
      ) : subView.view === "frequency" ? (
        <OptionList
          ariaLabel="Opakování"
          options={RECURRENCE_FREQUENCY_OPTIONS}
          value={frequency}
          onChange={pickFrequency}
        />
      ) : subView.view === "nextDate" ? (
        <Calendar
          today={today}
          value={nextDate}
          min={isEditing ? undefined : today}
          onSelect={pickNextDate}
        />
      ) : subView.view === "endsAt" ? (
        <Calendar
          today={today}
          value={endsAt}
          min={minimumEndDate}
          onSelect={pickEndsAt}
          onClear={() => pickEndsAt("")}
          clearLabel="Bez ukončení"
        />
      ) : (
        <CategoryOptionList
          ariaLabel="Kategorie pravidelné platby"
          categories={categoryOptions}
          value={categoryId}
          onChange={pickCategory}
          emptyDescription="Pro tento typ pravidelné platby zatím není vytvořená žádná aktivní kategorie."
        />
      )}
    </Modal>
  );
}
