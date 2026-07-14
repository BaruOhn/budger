"use client";

import React, {
  useEffect,
  useState,
  useTransition,
} from "react";

import { PiggyBank } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import {
  createSavingsGoal,
  updateSavingsGoal,
} from "../actions";

import { SavingsGoal } from "../types";

export default function CreateSavingsGoalModal({
  isOpen,
  onClose,
  walletId,
  goalToEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  goalToEdit?: SavingsGoal | null;
}) {
  const [name, setName] =
    useState("");

  const [
    targetAmount,
    setTargetAmount,
  ] = useState("");

  const [
    initialDeposit,
    setInitialDeposit,
  ] = useState("");

  const [isPending, startTransition] =
    useTransition();

  useEffect(() => {
    if (
      isOpen &&
      goalToEdit
    ) {
      setName(goalToEdit.name);

      setTargetAmount(
        goalToEdit.targetAmount.toString(),
      );

      setInitialDeposit("");

      return;
    }

    if (isOpen) {
      setName("");
      setTargetAmount("");
      setInitialDeposit("");
    }
  }, [
    isOpen,
    goalToEdit,
  ]);

  const handleSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const numericTarget =
      Number(targetAmount);

    const numericInitialDeposit =
      initialDeposit
        ? Number(initialDeposit)
        : undefined;

    if (
      !name.trim() ||
      !numericTarget ||
      numericTarget <= 0
    ) {
      alert(
        "Zadejte platný název a cílovou částku.",
      );

      return;
    }

    if (
      numericInitialDeposit !== undefined &&
      numericInitialDeposit < 0
    ) {
      alert(
        "Počáteční vklad nemůže být záporný.",
      );

      return;
    }

    startTransition(async () => {
      try {
        if (goalToEdit) {
          await updateSavingsGoal(
            walletId,
            goalToEdit.id,
            {
              name: name.trim(),
              targetAmount:
                numericTarget,
            },
          );
        } else {
          await createSavingsGoal(
            walletId,
            {
              name: name.trim(),
              targetAmount:
                numericTarget,
              initialDeposit:
                numericInitialDeposit,
            },
          );
        }

        onClose();
      } catch {
        alert(
          "Při ukládání cíle došlo k chybě.",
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
              {goalToEdit
                ? "Upravit cíl spoření"
                : "Nový cíl spoření"}
            </h2>

            <p className="mt-2 text-sm font-medium text-foreground-muted">
              {goalToEdit
                ? "Upravte název nebo cílovou částku."
                : "Dejte svému spoření konkrétní směr."}
            </p>
          </div>
        </div>

        <Field
          label="Název cíle"
          htmlFor="goal-name"
        >
          <input
            id="goal-name"
            value={name}
            onChange={(event) =>
              setName(
                event.target.value,
              )
            }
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

        <Field
          label="Cílová částka"
          htmlFor="target-amount"
        >
          <span className="mr-3 text-2xl font-black text-foreground-muted">
            Kč
          </span>

          <input
            id="target-amount"
            type="number"
            min="0"
            step="0.01"
            value={targetAmount}
            onChange={(event) =>
              setTargetAmount(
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

        {!goalToEdit && (
          <Field
            label="Počáteční vklad (volitelné)"
            htmlFor="initial-deposit"
          >
            <span className="mr-3 text-xl font-black text-foreground-muted">
              Kč
            </span>

            <input
              id="initial-deposit"
              type="number"
              min="0"
              step="0.01"
              value={initialDeposit}
              onChange={(event) =>
                setInitialDeposit(
                  event.target.value,
                )
              }
              placeholder="0"
              className="
                w-full
                bg-transparent
                text-right text-xl
                font-black
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
              "
            />
          </Field>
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
    </Modal>
  );
}