"use client";

import type { FormEvent } from "react";

import { useId, useMemo, useRef, useState, useTransition } from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { ColorPicker } from "@/components/ui/ColorPicker";

import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIconPicker from "@/features/categories/components/CategoryIconPicker";
import CategoryIconPickerView from "@/features/categories/components/CategoryIconPickerView";

import { getDefaultColor } from "@/lib/defaultColors";

import { formatAmountInput, parseAmountInput } from "@/lib/amount";

import { isDateOnlyString } from "@/lib/dateOnly";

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
}

type SavingsGoalFormProps = CreateSavingsGoalModalProps;

export default function CreateSavingsGoalModal({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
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
    />
  );
}

function SavingsGoalForm({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
}: SavingsGoalFormProps) {
  const [name, setName] = useState(() => goalToEdit?.name ?? "");

  // Vzhled cíle (S1b): nový cíl začíná ikonou spoření a zelenou.
  const [icon, setIcon] = useState<CategoryIconId>(
    () => goalToEdit?.icon ?? "savings",
  );

  const [color, setColor] = useState(
    () => goalToEdit?.color ?? getDefaultColor("green"),
  );

  // Výběr ikony nahradí formulář ve stejném okně (jako u kategorie).
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);

  const iconPickerTriggerRef = useRef<HTMLButtonElement>(null);

  const [targetAmount, setTargetAmount] = useState(() =>
    goalToEdit ? formatAmountInput(goalToEdit.targetAmount) : "",
  );

  const [initialDeposit, setInitialDeposit] = useState("");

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

  const closeIconPicker = () => {
    setIsIconPickerOpen(false);

    // Fokus zpět na tlačítko výběru ikony.
    window.requestAnimationFrame(() => {
      iconPickerTriggerRef.current?.focus();
    });
  };

  // Stav formuláře zůstává v této komponentě, výběr ikony ho nesmaže.
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      // Standardní hlavička, výběr ikony jako dílčí pohled (MOD1b).
      title={
        isIconPickerOpen
          ? "Vybrat ikonu"
          : goalToEdit
            ? "Upravit cíl spoření"
            : "Nový cíl spoření"
      }
      onBack={isIconPickerOpen ? closeIconPicker : undefined}
      backLabel="Zpět do formuláře cíle"
      footer={
        !isIconPickerOpen && (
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
      {isIconPickerOpen ? (
        <CategoryIconPickerView
          value={icon}
          color={color}
          onChange={(nextIcon) => {
            setIcon(nextIcon);
            closeIconPicker();
          }}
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

          {/* Ikona a barva jako u kategorie (S1b). */}
          <CategoryIconPicker
            ref={iconPickerTriggerRef}
            value={icon}
            color={color}
            disabled={isPending}
            onOpen={() => setIsIconPickerOpen(true)}
          />

          <ColorPicker
            value={color}
            onChange={setColor}
            label="Barva"
            disabled={isPending}
          />

          <Field label="Cílová částka" htmlFor="target-amount">
            <MoneyInput
              value={targetAmount}
              onValueChange={setTargetAmount}
              required
              className="text-2xl"
            />
          </Field>

          {!goalToEdit && (
            <>
              <Field
                label="Počáteční vklad (volitelné)"
                htmlFor="initial-deposit"
              >
                <MoneyInput
                  value={initialDeposit}
                  onValueChange={setInitialDeposit}
                  className="text-xl"
                />
              </Field>

              {(parseAmountInput(initialDeposit) ?? 0) > 0 && (
                <Field
                  label="Datum počátečního vkladu"
                  htmlFor="initial-deposit-date"
                >
                  <TextInput
                    type="date"
                    value={initialDepositDate}
                    min={dateBounds.min}
                    max={dateBounds.max}
                    onChange={(event) =>
                      setInitialDepositDate(event.target.value)
                    }
                    required
                    className="font-semibold"
                  />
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
