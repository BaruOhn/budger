"use client";

import type { FormEvent } from "react";

import { useMemo, useRef, useState, useTransition } from "react";

import { ArrowLeft } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import AmountInput from "@/components/ui/AmountInput";
import { Field } from "@/components/ui/Field";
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

type SavingsGoalFormProps = Omit<CreateSavingsGoalModalProps, "isOpen">;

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
    <Modal isOpen={isOpen} onClose={onClose}>
      <SavingsGoalForm
        key={formKey}
        onClose={onClose}
        walletId={walletId}
        goalToEdit={goalToEdit}
      />
    </Modal>
  );
}

function SavingsGoalForm({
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
      setError("Zadejte platný název a cílovou částku.");

      return;
    }

    if (numericInitialDeposit === null) {
      setError("Zadejte platnou částku počátečního vkladu.");

      return;
    }

    if (numericInitialDeposit > 0 && !isDateOnlyString(initialDepositDate)) {
      setError("Vyberte platné datum počátečního vkladu.");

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
  if (isIconPickerOpen) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
        <div className="relative flex min-h-10 items-center justify-center">
          <button
            type="button"
            onClick={closeIconPicker}
            aria-label="Zpět do formuláře cíle"
            className="absolute left-0 flex size-10 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
          >
            <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <h2 className="text-xl font-black tracking-tight text-foreground">
            Vybrat ikonu
          </h2>
        </div>

        <CategoryIconPickerView
          value={icon}
          color={color}
          onChange={(nextIcon) => {
            setIcon(nextIcon);
            closeIconPicker();
          }}
        />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-lg flex-col gap-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {goalToEdit ? "Upravit cíl spoření" : "Nový cíl spoření"}
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            {goalToEdit
              ? "Upravte název, vzhled nebo cílovou částku."
              : "Dejte svému spoření konkrétní směr."}
          </p>
        </div>
      </div>

      <Field label="Název cíle" htmlFor="goal-name">
        <input
          id="goal-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          placeholder="Např. Dovolená, auto..."
          className="
            w-full
            bg-transparent
            font-bold
            text-foreground
            outline-none
            placeholder:text-foreground-disabled
          "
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
        <span className="mr-3 text-2xl font-black text-foreground-muted">
          Kč
        </span>

        <AmountInput
          id="target-amount"
          value={targetAmount}
          onValueChange={setTargetAmount}
          required
          className="text-2xl"
        />
      </Field>

      {!goalToEdit && (
        <>
          <Field label="Počáteční vklad (volitelné)" htmlFor="initial-deposit">
            <span className="mr-3 text-xl font-black text-foreground-muted">
              Kč
            </span>

            <AmountInput
              id="initial-deposit"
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
              <input
                id="initial-deposit-date"
                type="date"
                value={initialDepositDate}
                min={dateBounds.min}
                max={dateBounds.max}
                onChange={(event) => setInitialDepositDate(event.target.value)}
                required
                className="
                  w-full
                  bg-transparent
                  py-2
                  font-semibold
                  text-foreground
                  outline-none
                "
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

      <div className="pt-2">
        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={isPending}
          className="h-16 w-full text-lg"
        >
          {isPending
            ? "Ukládám..."
            : goalToEdit
              ? "Uložit změny"
              : "Vytvořit cíl"}
        </Button>
      </div>
    </form>
  );
}
