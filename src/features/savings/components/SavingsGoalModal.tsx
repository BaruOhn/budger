"use client";

import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Calendar from "@/components/ui/Calendar";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import NameField from "@/components/ui/form/NameField";
import PickerTile from "@/components/ui/form/PickerTile";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import { useServerAction } from "@/components/ui/use-server-action";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import {
  AppearanceTiles,
  getColorSubView,
  getIconSubView,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import {
  formatAmountInput,
  INVALID_AMOUNT_MESSAGE,
  parseAmountInput,
  positiveAmountError,
} from "@/lib/amount";
import { formatDateOnlyLabel } from "@/lib/date-label";
import { isDateOnlyString, todayDateOnly } from "@/lib/date-only";
import { getDefaultColor } from "@/lib/default-colors";
import { recordNameError } from "@/lib/record-name";
import { getTransactionDateBounds } from "@/lib/transaction-date";

import { createSavingsGoal, updateSavingsGoal } from "../actions";
import type { SavingsGoal } from "../types";

interface SavingsGoalModalProps {
  onClose: () => void;
  walletId: string;
  goalToEdit?: SavingsGoal | null;

  // Smazání nabízí jen okno úpravy v detailu cíle.
  onDelete?: () => void;

  // Předvyplnění nového cíle z karty Tip nebo z průvodce Jak spořit.
  initialValues?: {
    name: string;
    targetAmount: number | null;
    depositAmount?: number;
  };
}

/**
 * Vykreslí okno nového nebo upravovaného cíle spoření. Nový cíl může mít
 * rovnou počáteční vklad.
 */
export default function SavingsGoalModal({
  onClose,
  walletId,
  goalToEdit,
  onDelete,
  initialValues,
}: SavingsGoalModalProps) {
  const subView = useSubView<AppearanceView | "depositDate">();
  const [name, setName] = useState(
    () => goalToEdit?.name ?? initialValues?.name ?? "",
  );
  const [icon, setIcon] = useState<CategoryIconId>(
    () => goalToEdit?.icon ?? "savings",
  );
  const [color, setColor] = useState(
    () => goalToEdit?.color ?? getDefaultColor("green"),
  );
  const [targetAmount, setTargetAmount] = useState(() => {
    const preset = goalToEdit?.targetAmount ?? initialValues?.targetAmount;

    return preset ? formatAmountInput(preset) : "";
  });
  const [initialDeposit, setInitialDeposit] = useState(() =>
    initialValues?.depositAmount
      ? formatAmountInput(initialValues.depositAmount)
      : "",
  );
  const [initialDepositDate, setInitialDepositDate] = useState(() =>
    todayDateOnly(),
  );
  const { run, isPending, error, setError } = useServerAction();
  const { errors, showErrors, clearErrors } = useFormErrors<
    "name" | "target" | "initialDeposit" | "depositDate"
  >(() => setError(null));
  const dateBounds = useMemo(() => getTransactionDateBounds(), []);

  const handleSubmit = () => {
    const numericTarget = parseAmountInput(targetAmount);
    // Prázdné pole znamená cíl bez počátečního vkladu.
    const numericInitialDeposit = initialDeposit.trim()
      ? parseAmountInput(initialDeposit)
      : 0;

    const hasErrors = showErrors({
      name: recordNameError(name, "cíle"),
      target: positiveAmountError(numericTarget),
      initialDeposit:
        numericInitialDeposit === null ? INVALID_AMOUNT_MESSAGE : null,
      depositDate:
        numericInitialDeposit && !isDateOnlyString(initialDepositDate)
          ? "Vyber platné datum počátečního vkladu."
          : null,
    });

    // Neplatné částky mají vždy chybu, podmínka je i pro TypeScript.
    if (hasErrors || numericTarget === null || numericInitialDeposit === null) {
      return;
    }

    const goalData = {
      name: name.trim(),
      targetAmount: numericTarget,
      icon,
      color,
    };

    void run(
      () =>
        goalToEdit
          ? updateSavingsGoal(walletId, goalToEdit.id, goalData)
          : createSavingsGoal(walletId, {
              ...goalData,
              initialDeposit:
                numericInitialDeposit > 0
                  ? { amount: numericInitialDeposit, date: initialDepositDate }
                  : undefined,
            }),
      { onSuccess: onClose },
    );
  };

  const isDirty = useIsDirty({
    name,
    icon,
    color,
    targetAmount,
    initialDeposit,
    initialDepositDate,
  });

  return (
    <FormModal
      title={goalToEdit ? "Upravit cíl spoření" : "Nový cíl spoření"}
      submitLabel={goalToEdit ? "Uložit změny" : "Vytvořit cíl"}
      error={error}
      errorTitle="Cíl se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({
        onDelete: goalToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      subView={subView}
      subViews={{
        icon: getIconSubView({
          icon,
          color,
          onChange: (nextIcon) => {
            setIcon(nextIcon);
            subView.back();
          },
        }),
        color: getColorSubView(color, (nextColor) => {
          setColor(nextColor);
          subView.back();
        }),
        depositDate: {
          title: "Vybrat datum",
          content: (
            <Calendar
              value={initialDepositDate}
              min={dateBounds.min}
              max={dateBounds.max}
              onSelect={(value) => {
                setInitialDepositDate(value);
                clearErrors(["depositDate"]);
                subView.back();
              }}
            />
          ),
        },
      }}
    >
      <NameField
        label="Název cíle"
        value={name}
        onChange={(value) => {
          setName(value);
          clearErrors(["name"]);
        }}
        error={errors.name}
        placeholder="Např. Dovolená, auto…"
      />

      <Field
        label="Cílová částka"
        htmlFor="target-amount"
        required
        error={errors.target}
      >
        <MoneyInput
          value={targetAmount}
          onValueChange={(value) => {
            setTargetAmount(value);
            clearErrors(["target"]);
          }}
          required
        />
      </Field>

      <AppearanceTiles
        idPrefix="goal"
        icon={icon}
        color={color}
        onOpen={subView.open}
      />

      {!goalToEdit && (
        <>
          <Field
            label="Počáteční vklad (volitelné)"
            htmlFor="initial-deposit"
            error={errors.initialDeposit}
          >
            <MoneyInput
              value={initialDeposit}
              onValueChange={(value) => {
                setInitialDeposit(value);
                clearErrors(["initialDeposit"]);
              }}
            />
          </Field>

          {(parseAmountInput(initialDeposit) ?? 0) > 0 && (
            <Field
              label="Datum počátečního vkladu"
              htmlFor="initial-deposit-date"
              error={errors.depositDate}
            >
              <PickerTile
                onOpen={() => subView.open("depositDate")}
                leading={<CalendarDays size={22} aria-hidden="true" />}
              >
                {formatDateOnlyLabel(initialDepositDate, todayDateOnly())}
              </PickerTile>
            </Field>
          )}
        </>
      )}
    </FormModal>
  );
}
