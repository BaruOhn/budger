"use client";

import type { FormEvent } from "react";

import { useId, useMemo, useState, useTransition } from "react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import Calendar from "@/components/ui/Calendar";
import InlineAlert from "@/components/ui/InlineAlert";

import { formatAmountInput, parseAmountInput } from "@/lib/amount";

import { isDateOnlyString } from "@/lib/dateOnly";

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

  // Cíl nového pohybu; při úpravě (např. z Transakcí) není potřeba.
  goalId?: string;

  // Smazat v patičce okna úpravy (rozhodnutí 27).
  onDelete?: () => void;

  // Typ nového pohybu; při úpravě se bere z upravovaného záznamu.
  movementType: SavingsMovementType;
  contributionToEdit?: SavingsContributionItem | null;
}

const TEXTS: Record<
  SavingsMovementType,
  {
    newTitle: string;
    editTitle: string;
    dateLabel: string;
    submit: string;
    invalidAmount: string;
    invalidDate: string;
  }
> = {
  deposit: {
    newTitle: "Nový vklad",
    editTitle: "Upravit vklad",
    dateLabel: "Datum vkladu",
    submit: "Přidat peníze",
    invalidAmount: "Zadej platnou částku vkladu.",
    invalidDate: "Vyber platné datum vkladu.",
  },
  withdrawal: {
    newTitle: "Výběr ze spoření",
    editTitle: "Upravit výběr",
    dateLabel: "Datum výběru",
    submit: "Vybrat peníze",
    invalidAmount: "Zadej platnou částku výběru.",
    invalidDate: "Vyber platné datum výběru.",
  },
};

type ContributionFormProps = ContributionModalProps;

export default function ContributionModal({
  isOpen,
  onClose,
  walletId,
  goalId,
  movementType,
  contributionToEdit,
  onDelete,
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
  ].join(":");

  return (
    <ContributionForm
      key={formKey}
      isOpen={isOpen}
      onClose={onClose}
      walletId={walletId}
      goalId={goalId}
      movementType={movementType}
      contributionToEdit={contributionToEdit}
      onDelete={onDelete}
    />
  );
}

function ContributionForm({
  isOpen,
  onClose,
  walletId,
  goalId,
  movementType,
  contributionToEdit,
  onDelete,
}: ContributionFormProps) {
  const type = contributionToEdit?.type ?? movementType;

  const texts = TEXTS[type];

  const [amount, setAmount] = useState(() =>
    contributionToEdit ? formatAmountInput(contributionToEdit.amount) : "",
  );

  const [contributionDate, setContributionDate] = useState(
    () => contributionToEdit?.rawDate ?? getDefaultContributionDate(),
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const formId = useId();

  // Výběr data v kalendáři jako dílčí pohled okna (MOD1g).
  const subView = useSubView<"date">();

  // Celá podporovaná historie, Spoření nemá výběr měsíce (rozhodnutí 23).
  const dateBounds = useMemo(() => getContributionDateBounds(), []);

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
        : goalId
          ? await createSavingsMovement(walletId, goalId, { ...payload, type })
          : { ok: false as const, error: "Chybí cíl spoření." };

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({ amount, contributionDate });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: contributionToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      fitContent
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.isForm
          ? contributionToEdit
            ? texts.editTitle
            : texts.newTitle
          : "Vybrat datum"
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře"
      backButtonRef={subView.backButtonRef}
      // Datum těsně pod nadpisem místo samostatného pole (MOD1b).
      subtitle={
        subView.isForm && (
          <HeaderDatePicker
            label={texts.dateLabel}
            value={contributionDate}
            onOpen={() => subView.open("date")}
            disabled={isPending}
          />
        )
      }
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
              : contributionToEdit
                ? "Uložit změny"
                : texts.submit}
          </Button>
        )
      }
    >
      {subView.isForm ? (
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field label="Částka" htmlFor="contrib-amount">
            <MoneyInput value={amount} onValueChange={setAmount} required />
          </Field>

          {error && (
            <InlineAlert tone="danger" title="Záznam se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      ) : (
        <Calendar
          value={contributionDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onSelect={(value) => {
            setContributionDate(value);

            subView.back();
          }}
        />
      )}
    </Modal>
  );
}
