"use client";

import type { FormEvent } from "react";

import { useMemo, useState, useTransition } from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import AmountInput from "@/components/ui/AmountInput";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import { formatAmountInput, parseAmountInput } from "@/lib/amount";

import { isDateOnlyString } from "@/lib/dateOnly";

import type { MonthKey } from "@/lib/history/period";

import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";

import type { SavingsMovementType } from "@/lib/transaction-type";

import { createSavingsMovement, updateSavingsMovement } from "../actions";

import type { SavingsContributionItem } from "../types";

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalId: string;
  monthKey: MonthKey;

  // Typ nového pohybu; při úpravě se bere z upravovaného záznamu.
  movementType: SavingsMovementType;
  contributionToEdit?: SavingsContributionItem | null;
}

const TEXTS: Record<
  SavingsMovementType,
  {
    newTitle: string;
    editTitle: string;
    newHint: string;
    editHint: string;
    dateLabel: string;
    submit: string;
    invalidAmount: string;
    invalidDate: string;
  }
> = {
  deposit: {
    newTitle: "Nový vklad",
    editTitle: "Upravit vklad",
    newHint: "Každý krok vás posouvá blíž k cíli.",
    editHint: "Upravte částku nebo datum uloženého vkladu.",
    dateLabel: "Datum vkladu",
    submit: "Přidat peníze",
    invalidAmount: "Zadejte platnou částku vkladu.",
    invalidDate: "Vyberte platné datum vkladu.",
  },
  withdrawal: {
    newTitle: "Výběr ze spoření",
    editTitle: "Upravit výběr",
    newHint: "Peníze se vrátí mezi volné peníze peněženky.",
    editHint: "Upravte částku nebo datum uloženého výběru.",
    dateLabel: "Datum výběru",
    submit: "Vybrat peníze",
    invalidAmount: "Zadejte platnou částku výběru.",
    invalidDate: "Vyberte platné datum výběru.",
  },
};

type ContributionFormProps = Omit<ContributionModalProps, "isOpen">;

export default function ContributionModal({
  isOpen,
  onClose,
  walletId,
  goalId,
  monthKey,
  movementType,
  contributionToEdit,
}: ContributionModalProps) {
  /*
   * Při každém otevření vytvoříme novou
   * instanci formuláře. Lokální stav se tak
   * inicializuje přímo z aktuálních props
   * bez synchronizačního useEffectu.
   */
  const formKey = [
    isOpen ? "open" : "closed",
    contributionToEdit?.id ?? `new-${movementType}`,
    goalId,
    monthKey,
  ].join(":");

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ContributionForm
        key={formKey}
        onClose={onClose}
        walletId={walletId}
        goalId={goalId}
        monthKey={monthKey}
        movementType={movementType}
        contributionToEdit={contributionToEdit}
      />
    </Modal>
  );
}

function ContributionForm({
  onClose,
  walletId,
  goalId,
  monthKey,
  movementType,
  contributionToEdit,
}: ContributionFormProps) {
  const type = contributionToEdit?.type ?? movementType;

  const texts = TEXTS[type];

  const [amount, setAmount] = useState(() =>
    contributionToEdit ? formatAmountInput(contributionToEdit.amount) : "",
  );

  const [contributionDate, setContributionDate] = useState(
    () => contributionToEdit?.rawDate ?? getDefaultContributionDate(monthKey),
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const dateBounds = useMemo(
    () => getContributionDateBounds(monthKey),
    [monthKey],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const numericAmount = parseAmountInput(amount);

    if (numericAmount === null || numericAmount <= 0) {
      setError(texts.invalidAmount);

      return;
    }

    if (!isDateOnlyString(contributionDate)) {
      setError(texts.invalidDate);

      return;
    }

    startTransition(async () => {
      const payload = { amount: numericAmount, date: contributionDate };

      const result = contributionToEdit
        ? await updateSavingsMovement(walletId, contributionToEdit.id, payload)
        : await createSavingsMovement(walletId, goalId, { ...payload, type });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-lg flex-col gap-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {contributionToEdit ? texts.editTitle : texts.newTitle}
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            {contributionToEdit ? texts.editHint : texts.newHint}
          </p>
        </div>
      </div>

      <Field label="Částka" htmlFor="contrib-amount">
        <span className="mr-3 text-2xl font-black text-foreground-muted">
          Kč
        </span>

        <AmountInput
          id="contrib-amount"
          value={amount}
          onValueChange={setAmount}
          required
          className="text-2xl"
        />
      </Field>

      <Field label={texts.dateLabel} htmlFor="contrib-date">
        <input
          id="contrib-date"
          type="date"
          value={contributionDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onChange={(event) => setContributionDate(event.target.value)}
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

      {error && (
        <InlineAlert tone="danger" title="Záznam se nepodařilo uložit">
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
            : contributionToEdit
              ? "Uložit změny"
              : texts.submit}
        </Button>
      </div>
    </form>
  );
}
