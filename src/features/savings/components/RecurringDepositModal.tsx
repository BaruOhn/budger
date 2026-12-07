"use client";

import { useId, useState, type FormEvent } from "react";

import { CalendarDays, Pause, Play, Repeat } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import Calendar from "@/components/ui/Calendar";
import { Field } from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  createRecurringDeposit,
  updateRecurringDeposit,
} from "@/features/recurring-transactions/actions";
import { RECURRENCE_FREQUENCY_OPTIONS } from "@/features/recurring-transactions/constants";
import type {
  RecurrenceFrequency,
  RecurringDeposit,
  RecurringDepositGoalOption,
  SaveRecurringDepositInput,
} from "@/features/recurring-transactions/types";
import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";
import { formatDateOnlyLabel } from "@/lib/dateLabel";
import { dateToDateOnlyInTimeZone, isDateOnlyString } from "@/lib/dateOnly";
import { HISTORY_TIME_ZONE } from "@/lib/history/period";

interface FormErrors {
  amount?: string;
  goal?: string;
  nextDate?: string;
  endsAt?: string;
  form?: string;
}

type FormField = Exclude<keyof FormErrors, "form">;

/**
 * Okno pravidelného vkladu do cíle spoření (SAV-6). Stejná struktura
 * a pravidla jako okno pravidelné platby (rozhodnutí 25 a 28): částka,
 * cíl místo kategorie, opakování a první výskyt, datum ukončení;
 * pozastavení, obnovení a odstranění jsou ikony v hlavičce. Vklad
 * nemá název ani štítky – jmenuje se podle cíle.
 */
export default function RecurringDepositModal({
  isOpen,
  onClose,
  item,
  walletId,
  goals,
  onPause,
  onResume,
  onDelete,
  actionPending = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  item: RecurringDeposit | null;
  walletId: string;
  goals: RecurringDepositGoalOption[];
  onPause?: () => void;
  onResume?: () => void;
  onDelete?: () => void;
  actionPending?: boolean;
}) {
  const formId = useId();

  const subView = useSubView<"goal" | "frequency" | "nextDate" | "endsAt">();

  const isEditing = item !== null;

  const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

  /*
   * Na výběr jsou cíle bez pravidelného vkladu (jeden na cíl) a cíl
   * upravovaného plánu.
   */
  const availableGoals = goals.filter(
    (goal) => !goal.hasPlan || goal.id === item?.goalId,
  );

  const [goalId, setGoalId] = useState(
    () =>
      item?.goalId ?? (availableGoals.length === 1 ? availableGoals[0].id : ""),
  );

  const selectedGoal = availableGoals.find((goal) => goal.id === goalId);

  const [amount, setAmount] = useState(
    item ? formatAmountInput(item.amount) : "",
  );

  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    item?.frequency ?? "monthly",
  );

  const [nextDate, setNextDate] = useState(item?.nextDate ?? today);

  const [endsAt, setEndsAt] = useState(item?.endsAt ?? "");

  const [isPending, setIsPending] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});

  const frequencyLabel =
    RECURRENCE_FREQUENCY_OPTIONS.find((option) => option.value === frequency)
      ?.label ?? "";

  const scheduleChanged = Boolean(
    item && (frequency !== item.frequency || nextDate !== item.nextDate),
  );

  // Ukončení nejdřív v den prvního (u úpravy bez změny harmonogramu kotvy) výskytu.
  const minimumEndDate = item
    ? scheduleChanged && isDateOnlyString(nextDate)
      ? nextDate
      : item.anchorDate
    : isDateOnlyString(nextDate)
      ? nextDate
      : undefined;

  const clearFieldError = (field: FormField) => {
    setErrors((current) =>
      current[field] || current.form
        ? { ...current, [field]: undefined, form: undefined }
        : current,
    );
  };

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    subView.reset();
    onClose();
  };

  const openView = (view: "goal" | "frequency" | "nextDate" | "endsAt") => {
    if (!isPending) {
      subView.open(view);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const numericAmount = parseAmountInput(amount);

    const nextErrors: FormErrors = {};

    if (numericAmount === null) {
      nextErrors.amount = INVALID_AMOUNT_MESSAGE;
    } else if (numericAmount <= 0) {
      nextErrors.amount = "Zadej částku vyšší než nula.";
    }

    if (!goalId) {
      nextErrors.goal = "Vyber cíl, do kterého se bude vkládat.";
    }

    const normalizedNextDate = isDateOnlyString(nextDate) ? nextDate : null;

    if (!normalizedNextDate) {
      nextErrors.nextDate = "Vyber platné datum.";
    } else if ((!item || scheduleChanged) && normalizedNextDate < today) {
      nextErrors.nextDate = item
        ? "Nový harmonogram nemůže začínat v minulosti."
        : "První vklad nemůže být v minulosti.";
    }

    const normalizedEndsAt = endsAt && isDateOnlyString(endsAt) ? endsAt : null;

    if (
      normalizedEndsAt &&
      minimumEndDate &&
      normalizedEndsAt < minimumEndDate
    ) {
      nextErrors.endsAt = "Datum ukončení nesmí být před prvním vkladem.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      return;
    }

    // Hodnoty už prošly kontrolou výše; podmínka je jen pro TypeScript.
    if (!normalizedNextDate || numericAmount === null) {
      return;
    }

    setErrors({});
    setIsPending(true);

    const payload: SaveRecurringDepositInput = {
      goalId,
      amount: numericAmount,
      frequency,
      nextDate: normalizedNextDate,
      endsAt: normalizedEndsAt,
    };

    const result = item
      ? await updateRecurringDeposit(walletId, item.id, payload)
      : await createRecurringDeposit(walletId, payload);

    setIsPending(false);

    if (!result.ok) {
      setErrors({ form: result.error });

      return;
    }

    onClose();
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({ goalId, amount, frequency, nextDate, endsAt });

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
            ? "Upravit pravidelný vklad"
            : "Nový pravidelný vklad"
          : subView.view === "goal"
            ? "Vybrat cíl"
            : subView.view === "frequency"
              ? "Opakování"
              : "Vybrat datum"
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře pravidelného vkladu"
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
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
                : "Přidat pravidelný vklad"}
          </Button>
        )
      }
    >
      {subView.isForm ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex w-full min-w-0 flex-col gap-6"
        >
          {errors.form && (
            <InlineAlert
              tone="danger"
              title="Pravidelný vklad se nepodařilo uložit"
            >
              {errors.form}
            </InlineAlert>
          )}

          <Field
            label="Částka"
            htmlFor="rd-amount"
            required
            error={errors.amount}
          >
            <MoneyInput
              value={amount}
              onValueChange={(value) => {
                setAmount(value);
                clearFieldError("amount");
              }}
              disabled={isPending}
              data-autofocus
              required
            />
          </Field>

          <Field label="Cíl" htmlFor="rd-goal" required error={errors.goal}>
            <PickerTile
              disabled={isPending}
              onOpen={() => openView("goal")}
              leading={
                selectedGoal && (
                  <CategoryIcon
                    icon={selectedGoal.icon}
                    color={selectedGoal.color}
                    size={32}
                  />
                )
              }
            >
              {selectedGoal?.name ?? "Vybrat cíl"}
            </PickerTile>
          </Field>

          {/* Rozložení jako u pravidelné platby (rozhodnutí 25 a 28). */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Opakování" htmlFor="rd-freq">
              <PickerTile
                disabled={isPending}
                onOpen={() => openView("frequency")}
                leading={<Repeat size={22} aria-hidden="true" />}
              >
                {frequencyLabel}
              </PickerTile>
            </Field>

            <Field
              label={isEditing ? "Další vklad" : "První vklad"}
              htmlFor="rd-date"
              required
              error={errors.nextDate}
            >
              <PickerTile
                disabled={isPending}
                onOpen={() => openView("nextDate")}
                leading={<CalendarDays size={22} aria-hidden="true" />}
              >
                {formatDateOnlyLabel(nextDate, today)}
              </PickerTile>
            </Field>
          </div>

          <Field
            label="Datum ukončení (volitelné)"
            htmlFor="rd-ends-at"
            error={errors.endsAt}
          >
            <PickerTile
              disabled={isPending}
              onOpen={() => openView("endsAt")}
              leading={<CalendarDays size={22} aria-hidden="true" />}
            >
              {endsAt ? formatDateOnlyLabel(endsAt, today) : "Bez ukončení"}
            </PickerTile>
          </Field>
        </form>
      ) : subView.view === "goal" ? (
        <OptionList
          ariaLabel="Cíl spoření"
          options={availableGoals.map((goal) => ({
            value: goal.id,
            label: goal.name,
          }))}
          value={goalId}
          onChange={(value) => {
            setGoalId(value);
            clearFieldError("goal");
            subView.back();
          }}
        />
      ) : subView.view === "frequency" ? (
        <OptionList
          ariaLabel="Opakování"
          options={RECURRENCE_FREQUENCY_OPTIONS}
          value={frequency}
          onChange={(value) => {
            setFrequency(value);
            setErrors((current) => ({
              ...current,
              nextDate: undefined,
              endsAt: undefined,
              form: undefined,
            }));
            subView.back();
          }}
        />
      ) : subView.view === "nextDate" ? (
        <Calendar
          today={today}
          value={nextDate}
          min={isEditing ? undefined : today}
          onSelect={(value) => {
            setNextDate(value);
            clearFieldError("nextDate");
            subView.back();
          }}
        />
      ) : (
        <Calendar
          today={today}
          value={endsAt}
          min={minimumEndDate}
          onSelect={(value) => {
            setEndsAt(value);
            clearFieldError("endsAt");
            subView.back();
          }}
          onClear={() => {
            setEndsAt("");
            subView.back();
          }}
          clearLabel="Bez ukončení"
        />
      )}
    </Modal>
  );
}
