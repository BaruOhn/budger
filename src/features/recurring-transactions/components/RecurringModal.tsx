"use client";

import { useId, useMemo, useState, type SubmitEvent } from "react";

import Modal from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import { getNoCategoryMessage } from "@/features/categories/no-category-message";
import TagOptionList from "@/features/tags/components/TagOptionList";
import type { TransactionTagOption } from "@/features/transactions/types";
import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";

import {
  createRecurringTransaction,
  updateRecurringTransaction,
} from "../actions";
import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "../constants";
import {
  clearFormErrors,
  RECURRING_SCHEDULE_VIEW_TITLES,
  validateRecurringSchedule,
  type RecurringScheduleErrors,
  type RecurringScheduleView,
} from "../recurring-schedule-form";
import type {
  CategorySelectOption,
  RecurringTransaction,
  SaveRecurringTransactionInput,
  TransactionType,
} from "../types";
import { useRecurringSchedule } from "../use-recurring-schedule";
import {
  getRecurringPlanHeaderActions,
  type RecurringPlanModalProps,
} from "./recurring-plan-modal";
import RecurringScheduleFields from "./RecurringScheduleFields";
import RecurringSchedulePicker from "./RecurringSchedulePicker";

interface RecurringFormErrors extends RecurringScheduleErrors {
  name?: string;
  amount?: string;
  category?: string;
  form?: string;
}

type RecurringField = Exclude<keyof RecurringFormErrors, "form">;

// Pořadí odpovídá polím ve formuláři, zaměříme první pole s chybou.
const FIELD_IDS: [RecurringField, string][] = [
  ["name", "r-label"],
  ["amount", "r-amount"],
  ["category", "r-category"],
  ["nextDate", "r-date"],
  ["endsAt", "r-ends-at"],
];

/**
 * Vykreslí okno nové nebo upravované pravidelné platby. Kategorii,
 * štítky, opakování a data vybírá uživatel v dílčích pohledech okna.
 */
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
}: RecurringPlanModalProps<RecurringTransaction> & {
  categories: CategorySelectOption[];

  // Štítky peněženky, archivované jen ty, které plán už má.
  tags: TransactionTagOption[];
}) {
  const formId = useId();
  const subView = useSubView<"category" | "tags" | RecurringScheduleView>();
  const schedule = useRecurringSchedule(item);
  const [label, setLabel] = useState(item?.label ?? "");
  const [amount, setAmount] = useState(
    item ? formatAmountInput(item.amount) : "",
  );
  const [type, setType] = useState<TransactionType>(item?.type ?? "expense");
  const [categoryId, setCategoryId] = useState(
    () =>
      item?.categoryId ??
      categories.find((category) => category.type === "expense")?.id ??
      "",
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    item?.tagIds ?? [],
  );
  const [isPending, setIsPending] = useState(false);
  const [errors, setErrors] = useState<RecurringFormErrors>({});

  // Archivovaný štítek ukážeme jen u plánu, který ho už má.
  const visibleTags = tags.filter(
    (tag) => !tag.archived || selectedTags.includes(tag.id),
  );
  const selectedTagOptions = visibleTags.filter((tag) =>
    selectedTags.includes(tag.id),
  );
  const categoryOptions = useMemo(
    () =>
      categories
        .filter((category) => category.type === type)
        .map((category) => ({
          value: category.id,
          label: category.name,
          icon: category.icon,
          color: category.color,
        })),
    [categories, type],
  );
  const selectedCategory = categories.find(
    (category) => category.id === categoryId && category.type === type,
  );

  const clearErrors = (fields: RecurringField[]) => {
    setErrors((current) => clearFormErrors(current, fields));
  };

  const openView = (view: "category" | "tags" | RecurringScheduleView) => {
    if (!isPending) {
      subView.open(view);
    }
  };

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    subView.reset();
    onClose();
  };

  // Kategorie jednoho typu u druhého neplatí, proto vybereme první platnou.
  const changeType = (nextType: TransactionType) => {
    if (isPending || nextType === type) {
      return;
    }

    setErrors({});
    setType(nextType);
    setCategoryId(
      categories.find((category) => category.type === nextType)?.id ?? "",
    );
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags((current) =>
      current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId],
    );
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const name = label.trim();
    const numericAmount = parseAmountInput(amount);
    const scheduleResult = validateRecurringSchedule(item, schedule.values, {
      kind: "payment",
      today: schedule.today,
    });
    const nextErrors: RecurringFormErrors = scheduleResult.ok
      ? {}
      : { ...scheduleResult.errors };

    if (!name) {
      nextErrors.name = "Zadej název pravidelné platby.";
    } else if (name.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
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

    // Neplatný harmonogram i částka mají vždy chybu, podmínka je i pro TypeScript.
    if (
      !scheduleResult.ok ||
      numericAmount === null ||
      Object.keys(nextErrors).length > 0
    ) {
      const firstInvalid = FIELD_IDS.find(([field]) => nextErrors[field]);

      setErrors(nextErrors);
      // Pole s chybou zaměříme až po vykreslení hlášky.
      window.requestAnimationFrame(() => {
        if (firstInvalid) {
          document.getElementById(firstInvalid[1])?.focus();
        }
      });

      return;
    }

    setErrors({});
    setIsPending(true);

    const payload: SaveRecurringTransactionInput = {
      name,
      amount: numericAmount,
      type,
      frequency: schedule.values.frequency,
      categoryId,
      nextDate: scheduleResult.nextDate,
      endsAt: scheduleResult.endsAt,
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

  const isDirty = useIsDirty({
    label,
    amount,
    type,
    categoryId,
    selectedTags,
    ...schedule.values,
  });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={getRecurringPlanHeaderActions({
        item,
        onPause,
        onResume,
        onDelete,
        disabled: isPending || actionPending,
      })}
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.view === "form"
          ? item
            ? "Upravit platbu"
            : "Nová pravidelná platba"
          : subView.view === "category"
            ? "Vybrat kategorii"
            : subView.view === "tags"
              ? "Vybrat štítky"
              : RECURRING_SCHEDULE_VIEW_TITLES[subView.view]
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
         * Různé `key` zabrání Reactu tlačítka zaměnit, jinak by „Hotovo“
         * během kliknutí změnilo typ na submit a odeslalo formulář.
         */
        subView.isForm ? (
          <Button
            key="submit"
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending || actionPending}
          >
            {isPending
              ? "Ukládám…"
              : item
                ? "Uložit změny"
                : "Přidat pravidelnou platbu"}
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
      {subView.view === "form" ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex w-full min-w-0 flex-col gap-6"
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
                clearErrors(["name"]);
              }}
              disabled={isPending}
              maxLength={MAX_RECURRING_TRANSACTION_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Nájem, Spotify…"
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
                clearErrors(["amount"]);
              }}
              disabled={isPending}
              required
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Kategorie"
              htmlFor="r-category"
              required
              error={errors.category}
            >
              <PickerTile
                disabled={isPending}
                onOpen={() => openView("category")}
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
              <PickerTile disabled={isPending} onOpen={() => openView("tags")}>
                {selectedTagOptions.length === 0
                  ? "Bez štítků"
                  : selectedTagOptions.length === 1
                    ? selectedTagOptions[0].label
                    : `${selectedTagOptions[0].label} +${selectedTagOptions.length - 1}`}
              </PickerTile>
            </Field>
          </div>

          <RecurringScheduleFields
            schedule={schedule}
            kind="payment"
            errors={errors}
            disabled={isPending}
            idPrefix="r"
            onOpenView={openView}
          />
        </form>
      ) : subView.view === "category" ? (
        <CategoryOptionList
          ariaLabel="Kategorie pravidelné platby"
          categories={categoryOptions}
          value={categoryId}
          onChange={(value) => {
            setCategoryId(value);
            clearErrors(["category"]);
            subView.back();
          }}
          emptyDescription={getNoCategoryMessage(type)}
        />
      ) : subView.view === "tags" ? (
        <TagOptionList
          tags={visibleTags}
          selectedIds={selectedTags}
          onToggle={toggleTag}
        />
      ) : (
        <RecurringSchedulePicker
          view={subView.view}
          schedule={schedule}
          onPicked={(clearedErrors) => {
            clearErrors(clearedErrors);
            subView.back();
          }}
        />
      )}
    </Modal>
  );
}
