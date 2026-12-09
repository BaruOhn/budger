"use client";

import type { FormEvent } from "react";

import { useId, useMemo, useState, useTransition } from "react";

import { CalendarDays } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import Calendar from "@/components/ui/Calendar";
import PickerTile from "@/components/ui/form/PickerTile";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import InlineAlert from "@/components/ui/InlineAlert";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";

import { getDefaultColor } from "@/lib/defaultColors";

import { formatAmountInput, parseAmountInput } from "@/lib/amount";

import { formatDateOnlyLabel } from "@/lib/dateLabel";
import { isDateOnlyString, localDateToDateOnly } from "@/lib/dateOnly";

import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";

import { createSavingsGoal, updateSavingsGoal } from "../actions";

import type { SavingsGoal } from "../types";

interface CreateSavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalToEdit?: SavingsGoal | null;

  // Smazat v patičce okna úpravy (rozhodnutí 27, z detailu cíle).
  onDelete?: () => void;

  /*
   * Předvyplnění nového cíle (T3 – „Odložit do spoření“ z karty Tip,
   * když ještě žádný cíl není): název, cílová částka a počáteční vklad.
   * Z průvodce Jak spořit (NEW-7) jen název, bez vkladu.
   */
  initialValues?: {
    name: string;
    targetAmount: number | null;
    depositAmount?: number;
  };
}

type SavingsGoalFormProps = CreateSavingsGoalModalProps;

export default function CreateSavingsGoalModal({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
  onDelete,
  initialValues,
}: CreateSavingsGoalModalProps) {
  /*
   * Změna klíče vytvoří novou instanci
   * formuláře při každém otevření, změně
   * cíle nebo peněženky.
   */
  const formKey = [
    isOpen ? "open" : "closed",
    goalToEdit?.id ?? "new",
    walletId,
  ].join(":");

  return (
    <SavingsGoalForm
      key={formKey}
      isOpen={isOpen}
      onClose={onClose}
      walletId={walletId}
      goalToEdit={goalToEdit}
      onDelete={onDelete}
      initialValues={initialValues}
    />
  );
}

function SavingsGoalForm({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
  onDelete,
  initialValues,
}: SavingsGoalFormProps) {
  const [name, setName] = useState(
    () => goalToEdit?.name ?? initialValues?.name ?? "",
  );

  // Vzhled cíle (S1b): nový cíl začíná ikonou spoření a zelenou.
  const [icon, setIcon] = useState<CategoryIconId>(
    () => goalToEdit?.icon ?? "savings",
  );

  const [color, setColor] = useState(
    () => goalToEdit?.color ?? getDefaultColor("green"),
  );

  // Ikona a barva ve vlastních dílčích pohledech (rozhodnutí 25).
  const subView = useSubView<AppearanceView | "depositDate">();

  const [targetAmount, setTargetAmount] = useState(() =>
    goalToEdit
      ? formatAmountInput(goalToEdit.targetAmount)
      : initialValues?.targetAmount
        ? formatAmountInput(initialValues.targetAmount)
        : "",
  );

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

  const formId = useId();

  // Celá podporovaná historie, Spoření nemá výběr měsíce (rozhodnutí 23).
  const dateBounds = useMemo(() => getContributionDateBounds(), []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const normalizedName = name.trim();

    const numericTarget = parseAmountInput(targetAmount);

    // Prázdné pole znamená „bez počátečního vkladu“.
    const numericInitialDeposit = initialDeposit.trim()
      ? parseAmountInput(initialDeposit)
      : 0;

    if (!normalizedName || numericTarget === null || numericTarget <= 0) {
      setError("Zadej platný název a cílovou částku.");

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

    startTransition(async () => {
      const result = goalToEdit
        ? await updateSavingsGoal(walletId, goalToEdit.id, {
            name: normalizedName,
            targetAmount: numericTarget,
            icon,
            color,
          })
        : await createSavingsGoal(walletId, {
            name: normalizedName,
            targetAmount: numericTarget,
            icon,
            color,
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

  const pickIcon = (nextIcon: CategoryIconId) => {
    setIcon(nextIcon);
    subView.back();
  };

  const pickColor = (nextColor: string) => {
    setColor(nextColor);
    subView.back();
  };

  // Stav formuláře zůstává v této komponentě, výběr ikony ho nesmaže.
  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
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
        subView.isForm
          ? goalToEdit
            ? "Upravit cíl spoření"
            : "Nový cíl spoření"
          : subView.view === "depositDate"
            ? "Vybrat datum"
            : APPEARANCE_VIEW_TITLES[subView.view as AppearanceView]
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      backLabel="Zpět do formuláře cíle"
      footer={
        subView.isForm && (
          <Button
            variant="primary"
            size="lg"
            type="submit"
            form={formId}
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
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
      ) : !subView.isForm ? (
        <AppearanceSubView
          view={subView.view as AppearanceView}
          icon={icon}
          color={color}
          onIconChange={pickIcon}
          onColorChange={pickColor}
        />
      ) : (
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field label="Název cíle" htmlFor="goal-name">
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              placeholder="Např. Dovolená, auto..."
            />
          </Field>

          <Field label="Cílová částka" htmlFor="target-amount">
            <MoneyInput
              value={targetAmount}
              onValueChange={setTargetAmount}
              required
            />
          </Field>

          {/* Ikona | Barva za částkou (rozhodnutí 25). */}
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
                      localDateToDateOnly(new Date()),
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
