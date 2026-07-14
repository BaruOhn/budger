"use client";

import React, {
  useEffect,
  useState,
  useTransition,
} from "react";

import { PlusCircle } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import {
  createContribution,
  updateContribution,
} from "../actions";

import { SavingsContributionItem } from "../types";

export default function ContributionModal({
  isOpen,
  onClose,
  walletId,
  goalId,
  contributionToEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalId: string;
  contributionToEdit?: SavingsContributionItem | null;
}) {
  const [amount, setAmount] =
    useState("");

  const [isPending, startTransition] =
    useTransition();

  useEffect(() => {
    if (
      isOpen &&
      contributionToEdit
    ) {
      setAmount(
        contributionToEdit.amount.toString(),
      );

      return;
    }

    if (isOpen) {
      setAmount("");
    }
  }, [
    isOpen,
    contributionToEdit,
  ]);

  const handleSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const numericAmount =
      Number(amount);

    if (
      !numericAmount ||
      numericAmount <= 0
    ) {
      alert(
        "Zadejte platnou částku vkladu.",
      );

      return;
    }

    startTransition(async () => {
      try {
        if (contributionToEdit) {
          await updateContribution(
            walletId,
            contributionToEdit.id,
            {
              amount: numericAmount,
            },
          );
        } else {
          await createContribution(
            walletId,
            goalId,
            {
              amount: numericAmount,
            },
          );
        }

        onClose();
      } catch {
        alert(
          "Při ukládání vkladu došlo k chybě.",
        );
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
    >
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
                ? "Upravte částku uloženého vkladu."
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
    </Modal>
  );
}