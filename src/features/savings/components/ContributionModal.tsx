"use client";

import type {
  FormEvent,
} from "react";

import {
  useMemo,
  useState,
  useTransition,
} from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import {
  isDateOnlyString,
} from "@/lib/dateOnly";

import type {
  MonthKey,
} from "@/lib/history/period";

import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";

import {
  createContribution,
  updateContribution,
} from "../actions";

import type {
  SavingsContributionItem,
} from "../types";

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalId: string;
  monthKey: MonthKey;
  contributionToEdit?:
    | SavingsContributionItem
    | null;
}

type ContributionFormProps =
  Omit<
    ContributionModalProps,
    "isOpen"
  >;

export default function ContributionModal({
  isOpen,
  onClose,
  walletId,
  goalId,
  monthKey,
  contributionToEdit,
}: ContributionModalProps) {
  /*
   * Při každém otevření vytvoříme novou
   * instanci formuláře. Lokální stav se tak
   * inicializuje přímo z aktuálních props
   * bez synchronizačního useEffectu.
   */
  const formKey = [
    isOpen
      ? "open"
      : "closed",
    contributionToEdit?.id ??
      "new",
    goalId,
    monthKey,
  ].join(":");

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
    >
      <ContributionForm
        key={formKey}
        onClose={onClose}
        walletId={walletId}
        goalId={goalId}
        monthKey={monthKey}
        contributionToEdit={
          contributionToEdit
        }
      />
    </Modal>
  );
}

function ContributionForm({
  onClose,
  walletId,
  goalId,
  monthKey,
  contributionToEdit,
}: ContributionFormProps) {
  const [
    amount,
    setAmount,
  ] = useState(
    () =>
      contributionToEdit
        ?.amount
        .toString() ?? "",
  );

  const [
    contributionDate,
    setContributionDate,
  ] = useState(
    () =>
      contributionToEdit
        ?.rawDate ??
      getDefaultContributionDate(
        monthKey,
      ),
  );

  const [
    isPending,
    startTransition,
  ] = useTransition();

  const dateBounds =
    useMemo(
      () =>
        getContributionDateBounds(
          monthKey,
        ),
      [monthKey],
    );

  const handleSubmit = (
    event:
      FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const numericAmount =
      Number(amount);

    if (
      !Number.isFinite(
        numericAmount,
      ) ||
      numericAmount <= 0
    ) {
      alert(
        "Zadejte platnou částku vkladu.",
      );

      return;
    }

    if (
      !isDateOnlyString(
        contributionDate,
      )
    ) {
      alert(
        "Vyberte platné datum vkladu.",
      );

      return;
    }

    startTransition(
      async () => {
        try {
          const payload = {
            amount:
              numericAmount,

            date:
              contributionDate,
          };

          if (
            contributionToEdit
          ) {
            await updateContribution(
              walletId,
              contributionToEdit.id,
              payload,
            );
          } else {
            await createContribution(
              walletId,
              goalId,
              payload,
            );
          }

          onClose();
        } catch {
          alert(
            "Při ukládání vkladu došlo k chybě.",
          );
        }
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-lg flex-col gap-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {contributionToEdit
              ? "Upravit vklad"
              : "Nový vklad"}
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            {contributionToEdit
              ? "Upravte částku nebo datum uloženého vkladu."
              : "Každý krok vás posouvá blíž k cíli."}
          </p>
        </div>
      </div>

      <Field
        label="Částka"
        htmlFor="contrib-amount"
      >
        <span className="mr-3 text-2xl font-black text-foreground-muted">
          Kč
        </span>

        <input
          id="contrib-amount"
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(event) =>
            setAmount(
              event.target.value,
            )
          }
          required
          placeholder="0"
          className="
            w-full
            bg-transparent
            text-right text-2xl
            font-black
            text-foreground
            outline-none
            placeholder:text-foreground-disabled
          "
        />
      </Field>

      <Field
        label="Datum vkladu"
        htmlFor="contrib-date"
      >
        <input
          id="contrib-date"
          type="date"
          value={contributionDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onChange={(event) =>
            setContributionDate(
              event.target.value,
            )
          }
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
              : "Přidat peníze"}
        </Button>
      </div>
    </form>
  );
}