"use client";

import {
  useId,
  useMemo,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";
import { CalendarDays } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Calendar from "@/components/ui/Calendar";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import { formatAmountInput, parseAmountInput } from "@/lib/amount";
import { formatDateOnlyLabel } from "@/lib/date-label";
import { isDateOnlyString } from "@/lib/date-only";
import { getDefaultColor } from "@/lib/default-colors";

import { createSavingsGoal, updateSavingsGoal } from "../actions";
import { MAX_SAVINGS_GOAL_NAME_LENGTH } from "../constants";
import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";
import type { SavingsGoal } from "../types";

interface SavingsGoalModalProps {
  isOpen: boolean;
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
 *
 * Při každém otevření vytvoříme novou instanci formuláře, takže se stav
 * nastaví z aktuálních vlastností bez synchronizace v `useEffect`.
 */
export default function SavingsGoalModal(props: SavingsGoalModalProps) {
  const formKey = [
    props.isOpen ? "open" : "closed",
    props.goalToEdit?.id ?? "new",
    props.walletId,
  ].join(":");

  return <SavingsGoalForm key={formKey} {...props} />;
}

function SavingsGoalForm({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
  onDelete,
  initialValues,
}: SavingsGoalModalProps) {
  const formId = useId();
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
    getDefaultContributionDate(),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dateBounds = useMemo(() => getContributionDateBounds(), []);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const normalizedName = name.trim();
    const numericTarget = parseAmountInput(targetAmount);
    // Prázdné pole znamená cíl bez počátečního vkladu.
    const numericInitialDeposit = initialDeposit.trim()
      ? parseAmountInput(initialDeposit)
      : 0;

    if (!normalizedName || numericTarget === null || numericTarget <= 0) {
      setError("Zadej platný název a cílovou částku.");

      return;
    }

    if (normalizedName.length > MAX_SAVINGS_GOAL_NAME_LENGTH) {
      setError(
        `Název cíle může mít maximálně ${MAX_SAVINGS_GOAL_NAME_LENGTH} znaků.`,
      );

      return;
    }

    if (numericInitialDeposit === null) {
      setError("Zadej platnou částku počátečního vkladu.");

      return;
    }

    if (numericInitialDeposit > 0 && !isDateOnlyString(initialDepositDate)) {
      setError("Vyber platné datum počátečního vkladu.");

      return;
    }

    const goalData = {
      name: normalizedName,
      targetAmount: numericTarget,
      icon,
      color,
    };

    startTransition(async () => {
      const result = goalToEdit
        ? await updateSavingsGoal(walletId, goalToEdit.id, goalData)
        : await createSavingsGoal(walletId, {
            ...goalData,
            initialContribution:
              numericInitialDeposit > 0
                ? { amount: numericInitialDeposit, date: initialDepositDate }
                : undefined,
          });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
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
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: goalToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={onClose}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.view === "form"
          ? goalToEdit
            ? "Upravit cíl spoření"
            : "Nový cíl spoření"
          : subView.view === "depositDate"
            ? "Vybrat datum"
            : APPEARANCE_VIEW_TITLES[subView.view]
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      backLabel="Zpět do formuláře cíle"
      footer={
        subView.isForm && (
          <Button
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending}
          >
            {isPending
              ? "Ukládám…"
              : goalToEdit
                ? "Uložit změny"
                : "Vytvořit cíl"}
          </Button>
        )
      }
    >
      {subView.view === "depositDate" ? (
        <Calendar
          value={initialDepositDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onSelect={(value) => {
            setInitialDepositDate(value);
            subView.back();
          }}
        />
      ) : subView.view !== "form" ? (
        <AppearanceSubView
          view={subView.view}
          icon={icon}
          color={color}
          onIconChange={(nextIcon) => {
            setIcon(nextIcon);
            subView.back();
          }}
          onColorChange={(nextColor) => {
            setColor(nextColor);
            subView.back();
          }}
        />
      ) : (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field
            label="Název cíle"
            htmlFor="goal-name"
            description={`${name.length}/${MAX_SAVINGS_GOAL_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={MAX_SAVINGS_GOAL_NAME_LENGTH}
              required
              placeholder="Např. Dovolená, auto…"
            />
          </Field>

          <Field label="Cílová částka" htmlFor="target-amount">
            <MoneyInput
              value={targetAmount}
              onValueChange={setTargetAmount}
              required
            />
          </Field>

          <AppearanceTiles
            idPrefix="goal"
            icon={icon}
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />

          {!goalToEdit && (
            <>
              <Field
                label="Počáteční vklad (volitelné)"
                htmlFor="initial-deposit"
              >
                <MoneyInput
                  value={initialDeposit}
                  onValueChange={setInitialDeposit}
                />
              </Field>

              {(parseAmountInput(initialDeposit) ?? 0) > 0 && (
                <Field
                  label="Datum počátečního vkladu"
                  htmlFor="initial-deposit-date"
                >
                  <PickerTile
                    disabled={isPending}
                    onOpen={() => subView.open("depositDate")}
                    leading={<CalendarDays size={22} aria-hidden="true" />}
                  >
                    {formatDateOnlyLabel(
                      initialDepositDate,
                      getDefaultContributionDate(),
                    )}
                  </PickerTile>
                </Field>
              )}
            </>
          )}

          {error && (
            <InlineAlert tone="danger" title="Cíl se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      )}
    </Modal>
  );
}
