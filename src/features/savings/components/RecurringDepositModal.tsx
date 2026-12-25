"use client";

import { useId, useState, type SubmitEvent } from "react";

import Modal from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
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
import RecurringSchedulePicker from "@/features/recurring-transactions/components/RecurringSchedulePicker";
import {
  clearFormErrors,
  RECURRING_SCHEDULE_VIEW_TITLES,
  validateRecurringSchedule,
  type RecurringScheduleErrors,
  type RecurringScheduleView,
} from "@/features/recurring-transactions/recurring-schedule-form";
import type {
  RecurringDeposit,
  RecurringDepositGoalOption,
  SaveRecurringDepositInput,
} from "@/features/recurring-transactions/types";
import { useRecurringSchedule } from "@/features/recurring-transactions/use-recurring-schedule";
import {
  INVALID_AMOUNT_MESSAGE,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/amount";

interface FormErrors extends RecurringScheduleErrors {
  amount?: string;
  goal?: string;
  form?: string;
}

type FormField = Exclude<keyof FormErrors, "form">;

/**
 * Vykreslí okno nového nebo upravovaného pravidelného vkladu do cíle
 * spoření. Vklad nemá název ani štítky, jmenuje se podle cíle.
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
}: RecurringPlanModalProps<RecurringDeposit> & {
  goals: RecurringDepositGoalOption[];
}) {
  const formId = useId();
  const subView = useSubView<"goal" | RecurringScheduleView>();
  const schedule = useRecurringSchedule(item);
  // Jediný cíl předvybereme, víc jich nabídneme ve výběru.
  const [goalId, setGoalId] = useState(
    () => item?.goalId ?? (goals.length === 1 ? goals[0].id : ""),
  );
  const [amount, setAmount] = useState(
    item ? formatAmountInput(item.amount) : "",
  );
  const [isPending, setIsPending] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const selectedGoal = goals.find((goal) => goal.id === goalId);

  const clearErrors = (fields: FormField[]) => {
    setErrors((current) => clearFormErrors(current, fields));
  };

  const openView = (view: "goal" | RecurringScheduleView) => {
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

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const numericAmount = parseAmountInput(amount);
    const scheduleResult = validateRecurringSchedule(item, schedule.values, {
      kind: "deposit",
      today: schedule.today,
    });
    const nextErrors: FormErrors = scheduleResult.ok
      ? {}
      : { ...scheduleResult.errors };

    if (numericAmount === null) {
      nextErrors.amount = INVALID_AMOUNT_MESSAGE;
    } else if (numericAmount <= 0) {
      nextErrors.amount = "Zadej částku vyšší než nula.";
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
    setIsPending(true);

    const payload: SaveRecurringDepositInput = {
      goalId,
      amount: numericAmount,
      frequency: schedule.values.frequency,
      nextDate: scheduleResult.nextDate,
      endsAt: scheduleResult.endsAt,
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

  const isDirty = useIsDirty({ goalId, amount, ...schedule.values });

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
            ? "Upravit pravidelný vklad"
            : "Nový pravidelný vklad"
          : subView.view === "goal"
            ? "Vybrat cíl"
            : RECURRING_SCHEDULE_VIEW_TITLES[subView.view]
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře pravidelného vkladu"
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
          <Button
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
                : "Přidat pravidelný vklad"}
          </Button>
        )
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
                clearErrors(["amount"]);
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

          <RecurringScheduleFields
            schedule={schedule}
            kind="deposit"
            errors={errors}
            disabled={isPending}
            idPrefix="rd"
            onOpenView={openView}
          />
        </form>
      ) : subView.view === "goal" ? (
        <OptionList
          ariaLabel="Cíl spoření"
          options={goals.map((goal) => ({ value: goal.id, label: goal.name }))}
          value={goalId}
          onChange={(value) => {
            setGoalId(value);
            clearErrors(["goal"]);
            subView.back();
          }}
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
