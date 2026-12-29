"use client";

import { useState } from "react";

import FormModal from "@/components/modals/FormModal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Field from "@/components/ui/Field";
import { focusFieldAfterRender } from "@/components/ui/form/field-control";
import MoneyInput from "@/components/ui/form/MoneyInput";
import NameField from "@/components/ui/form/NameField";
import PickerTile from "@/components/ui/form/PickerTile";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import { useServerAction } from "@/components/ui/use-server-action";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import { getNoCategoryMessage } from "@/features/categories/no-category-message";
import type { CategoryOption } from "@/features/categories/types";
import TagOptionList from "@/features/tags/components/TagOptionList";
import type { TagOption } from "@/features/tags/types";
import {
  formatAmountInput,
  parseAmountInput,
  positiveAmountError,
} from "@/lib/amount";
import { recordNameError } from "@/lib/record-name";

import {
  createRecurringTransaction,
  updateRecurringTransaction,
} from "../actions";
import {
  clearFormErrors,
  validateRecurringSchedule,
  type RecurringScheduleErrors,
  type RecurringScheduleView,
} from "../recurring-schedule-form";
import type {
  RecurringTransaction,
  SaveRecurringTransactionInput,
  TransactionType,
} from "../types";
import { useRecurringSchedule } from "../use-recurring-schedule";
import {
  getRecurringPlanHeaderActions,
  type RecurringPlanModalProps,
} from "./recurring-plan-modal";
import { getRecurringScheduleSubViews } from "./recurring-schedule-sub-views";
import RecurringScheduleFields from "./RecurringScheduleFields";

interface RecurringFormErrors extends RecurringScheduleErrors {
  name?: string;
  amount?: string;
  category?: string;
}

type RecurringField = keyof RecurringFormErrors;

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
  categories: CategoryOption[];

  // Štítky peněženky, archivované jen ty, které plán už má.
  tags: TagOption[];
}) {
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
  const { run, isPending, error, setError } = useServerAction();
  const [errors, setErrors] = useState<RecurringFormErrors>({});

  // Archivovaný štítek ukážeme jen u plánu, který ho už má.
  const visibleTags = tags.filter(
    (tag) => !tag.archived || selectedTags.includes(tag.id),
  );
  const selectedTagOptions = visibleTags.filter((tag) =>
    selectedTags.includes(tag.id),
  );
  const availableCategories = categories.filter(
    (category) => category.type === type,
  );
  const selectedCategory = availableCategories.find(
    (category) => category.id === categoryId,
  );

  const clearErrors = (fields: RecurringField[]) => {
    setErrors((current) => clearFormErrors(current, fields));
    setError(null);
  };

  // Kategorie jednoho typu u druhého neplatí, proto vybereme první platnou.
  const changeType = (nextType: TransactionType) => {
    if (nextType === type) {
      return;
    }

    setErrors({});
    setError(null);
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

  const handleSubmit = () => {
    const numericAmount = parseAmountInput(amount);
    const scheduleResult = validateRecurringSchedule(item, schedule.values, {
      kind: "payment",
      today: schedule.today,
    });
    const nextErrors: RecurringFormErrors = scheduleResult.ok
      ? {}
      : { ...scheduleResult.errors };

    const nameError = recordNameError(label, "pravidelné platby");

    if (nameError) {
      nextErrors.name = nameError;
    }

    const amountError = positiveAmountError(numericAmount);

    if (amountError) {
      nextErrors.amount = amountError;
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

      if (firstInvalid) {
        focusFieldAfterRender(firstInvalid[1]);
      }

      return;
    }

    setErrors({});

    const payload: SaveRecurringTransactionInput = {
      name: label.trim(),
      amount: numericAmount,
      type,
      frequency: schedule.values.frequency,
      categoryId,
      nextDate: scheduleResult.nextDate,
      endsAt: scheduleResult.endsAt,
      tagIds: selectedTags,
    };
    void run(
      () =>
        item
          ? updateRecurringTransaction(walletId, item.id, payload)
          : createRecurringTransaction(walletId, payload),
      { onSuccess: onClose },
    );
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
    <FormModal
      title={item ? "Upravit platbu" : "Nová pravidelná platba"}
      submitLabel={item ? "Uložit změny" : "Přidat pravidelnou platbu"}
      submitDisabled={actionPending}
      error={error}
      errorTitle="Pravidelnou platbu se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={getRecurringPlanHeaderActions({
        item,
        onPause,
        onResume,
        onDelete,
        disabled: isPending || actionPending,
      })}
      header={
        <SegmentedControl
          ariaLabel="Typ platby"
          fullWidth
          disabled={isPending}
          value={type}
          onChange={changeType}
          options={TRANSACTION_TYPE_OPTIONS}
        />
      }
      subView={subView}
      subViews={{
        category: {
          title: "Vybrat kategorii",
          content: (
            <CategoryOptionList
              ariaLabel="Kategorie pravidelné platby"
              categories={availableCategories}
              value={categoryId}
              onChange={(value) => {
                setCategoryId(value);
                clearErrors(["category"]);
                subView.back();
              }}
              emptyDescription={getNoCategoryMessage(type)}
            />
          ),
        },
        tags: {
          title: "Vybrat štítky",
          hasDoneButton: true,
          content: (
            <TagOptionList
              tags={visibleTags}
              selectedIds={selectedTags}
              onToggle={toggleTag}
            />
          ),
        },
        ...getRecurringScheduleSubViews(schedule, (clearedErrors) => {
          clearErrors(clearedErrors);
          subView.back();
        }),
      }}
    >
      <NameField
        id="r-label"
        label="Název"
        value={label}
        onChange={(value) => {
          setLabel(value);
          clearErrors(["name"]);
        }}
        error={errors.name}
        placeholder="Např. Nájem, Spotify…"
        autoFocus
      />

      <Field label="Částka" htmlFor="r-amount" required error={errors.amount}>
        <MoneyInput
          negative={type === "expense"}
          value={amount}
          onValueChange={(value) => {
            setAmount(value);
            clearErrors(["amount"]);
          }}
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
            onOpen={() => subView.open("category")}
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
          <PickerTile onOpen={() => subView.open("tags")}>
            {selectedTagOptions.length === 0
              ? "Bez štítků"
              : selectedTagOptions.length === 1
                ? selectedTagOptions[0].name
                : `${selectedTagOptions[0].name} +${selectedTagOptions.length - 1}`}
          </PickerTile>
        </Field>
      </div>

      <RecurringScheduleFields
        schedule={schedule}
        kind="payment"
        errors={errors}
        idPrefix="r"
        onOpenView={subView.open}
      />
    </FormModal>
  );
}
