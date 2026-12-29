"use client";

import { useState } from "react";

import FormModal from "@/components/modals/FormModal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import OptionList from "@/components/ui/OptionList";
import { useServerAction } from "@/components/ui/use-server-action";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  createRecurringDeposit,
  updateRecurringDeposit,
} from "@/features/recurring-transactions/actions";
import {
  getRecurringPlanHeaderActions,
  type RecurringPlanModalProps,
} from "@/features/recurring-transactions/components/recurring-plan-modal";
import RecurringScheduleFields from "@/features/recurring-transactions/components/RecurringScheduleFields";
import { getRecurringScheduleSubViews } from "@/features/recurring-transactions/components/recurring-schedule-sub-views";
import {
  clearFormErrors,
  validateRecurringSchedule,
  type RecurringScheduleErrors,
  type RecurringScheduleView,
} from "@/features/recurring-transactions/recurring-schedule-form";
import type {
  RecurringDeposit,
  SaveRecurringDepositInput,
} from "@/features/recurring-transactions/types";
import { useRecurringSchedule } from "@/features/recurring-transactions/use-recurring-schedule";
import {
  formatAmountInput,
  parseAmountInput,
  positiveAmountError,
} from "@/lib/amount";

import type { SavingsGoalOption } from "../types";

interface FormErrors extends RecurringScheduleErrors {
  amount?: string;
  goal?: string;
}

type FormField = keyof FormErrors;

/**
 * Vykreslí okno nového nebo upravovaného pravidelného vkladu do cíle
 * spoření. Vklad nemá název ani štítky, jmenuje se podle cíle.
 */
export default function RecurringDepositModal({
  onClose,
  item,
  walletId,
  goals,
  onPause,
  onResume,
  onDelete,
  actionPending = false,
}: RecurringPlanModalProps<RecurringDeposit> & { goals: SavingsGoalOption[] }) {
  const subView = useSubView<"goal" | RecurringScheduleView>();
  const schedule = useRecurringSchedule(item);
  // Jediný cíl předvybereme, víc jich nabídneme ve výběru.
  const [goalId, setGoalId] = useState(
    () => item?.goalId ?? (goals.length === 1 ? goals[0].id : ""),
  );
  const [amount, setAmount] = useState(
    item ? formatAmountInput(item.amount) : "",
  );
  const { run, isPending, error, setError } = useServerAction();
  const [errors, setErrors] = useState<FormErrors>({});
  const selectedGoal = goals.find((goal) => goal.id === goalId);

  const clearErrors = (fields: FormField[]) => {
    setErrors((current) => clearFormErrors(current, fields));
    setError(null);
  };

  const handleSubmit = () => {
    const numericAmount = parseAmountInput(amount);
    const scheduleResult = validateRecurringSchedule(item, schedule.values, {
      kind: "deposit",
      today: schedule.today,
    });
    const nextErrors: FormErrors = scheduleResult.ok
      ? {}
      : { ...scheduleResult.errors };

    const amountError = positiveAmountError(numericAmount);

    if (amountError) {
      nextErrors.amount = amountError;
    }

    if (!goalId) {
      nextErrors.goal = "Vyber cíl, do kterého se bude vkládat.";
    }

    // Neplatný harmonogram i částka mají vždy chybu, podmínka je i pro TypeScript.
    if (
      !scheduleResult.ok ||
      numericAmount === null ||
      Object.keys(nextErrors).length > 0
    ) {
      setErrors(nextErrors);

      return;
    }

    setErrors({});

    const payload: SaveRecurringDepositInput = {
      goalId,
      amount: numericAmount,
      frequency: schedule.values.frequency,
      nextDate: scheduleResult.nextDate,
      endsAt: scheduleResult.endsAt,
    };
    void run(
      () =>
        item
          ? updateRecurringDeposit(walletId, item.id, payload)
          : createRecurringDeposit(walletId, payload),
      { onSuccess: onClose },
    );
  };

  const isDirty = useIsDirty({ goalId, amount, ...schedule.values });

  return (
    <FormModal
      title={item ? "Upravit pravidelný vklad" : "Nový pravidelný vklad"}
      submitLabel={item ? "Uložit změny" : "Přidat pravidelný vklad"}
      submitDisabled={actionPending}
      error={error}
      errorTitle="Pravidelný vklad se nepodařilo uložit"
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
      subView={subView}
      subViews={{
        goal: {
          title: "Vybrat cíl",
          content: (
            <OptionList
              ariaLabel="Cíl spoření"
              options={goals.map((goal) => ({
                value: goal.id,
                label: goal.name,
              }))}
              value={goalId}
              onChange={(value) => {
                setGoalId(value);
                clearErrors(["goal"]);
                subView.back();
              }}
            />
          ),
        },
        ...getRecurringScheduleSubViews(schedule, (clearedErrors) => {
          clearErrors(clearedErrors);
          subView.back();
        }),
      }}
    >
      <Field label="Částka" htmlFor="rd-amount" required error={errors.amount}>
        <MoneyInput
          value={amount}
          onValueChange={(value) => {
            setAmount(value);
            clearErrors(["amount"]);
          }}
          data-autofocus
          required
        />
      </Field>

      <Field label="Cíl" htmlFor="rd-goal" required error={errors.goal}>
        <PickerTile
          onOpen={() => subView.open("goal")}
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

      <RecurringScheduleFields
        schedule={schedule}
        kind="deposit"
        errors={errors}
        idPrefix="rd"
        onOpenView={subView.open}
      />
    </FormModal>
  );
}
