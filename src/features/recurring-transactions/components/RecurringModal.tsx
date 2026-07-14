"use client";

import React, {
  useEffect,
  useState,
  useTransition,
} from "react";

import { ChevronDown } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { cn } from "@/lib/utils";

import {
  CategorySelectOption,
  RecurrenceFrequency,
  RecurringTransaction,
} from "../types";

import {
  createRecurringTransaction,
  updateRecurringTransaction,
} from "../actions";

export default function RecurringModal({
  isOpen,
  onClose,
  item,
  walletId,
  categories,
}: {
  isOpen: boolean;
  onClose: () => void;
  item?: RecurringTransaction | null;
  walletId: string;
  categories: CategorySelectOption[];
}) {
  const [label, setLabel] =
    useState("");

  const [amount, setAmount] =
    useState("");

  const [type, setType] =
    useState<
      "income" | "expense"
    >("expense");

  const [frequency, setFrequency] =
    useState<RecurrenceFrequency>(
      "monthly",
    );

  const [categoryId, setCategoryId] =
    useState("");

  const [nextDate, setNextDate] =
    useState("");

  const [isPending, startTransition] =
    useTransition();

  useEffect(() => {
    if (item && isOpen) {
      setLabel(item.label);

      setAmount(
        Math.abs(item.amount).toString(),
      );

      setType(item.type);
      setFrequency(item.frequency);
      setCategoryId(item.categoryId);

      setNextDate(
        item.nextDate.split("T")[0],
      );

      return;
    }

    if (isOpen) {
      setLabel("");
      setAmount("");
      setType("expense");
      setFrequency("monthly");

      setCategoryId(
        categories.length > 0
          ? categories[0].id
          : "",
      );

      setNextDate(
        new Date()
          .toISOString()
          .split("T")[0],
      );
    }
  }, [
    item,
    isOpen,
    categories,
  ]);

  const handleSubmit = (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    const numericAmount =
      Number(amount);

    if (
      !label.trim() ||
      !numericAmount ||
      numericAmount <= 0 ||
      !categoryId ||
      !nextDate
    ) {
      alert(
        "Vyplňte prosím všechna povinná pole platnou hodnotou.",
      );

      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          name: label.trim(),
          amount: numericAmount,
          type,
          frequency,
          categoryId,
          nextDate:
            new Date(nextDate),
        };

        if (item) {
          await updateRecurringTransaction(
            walletId,
            item.id,
            payload,
          );
        } else {
          await createRecurringTransaction(
            walletId,
            payload,
          );
        }

        onClose();
      } catch {
        alert(
          "Při ukládání došlo k chybě.",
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
        <div className="text-center">
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {item
              ? "Upravit platbu"
              : "Nová pravidelná platba"}
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            Nastavte částku, interval a datum
            dalšího opakování.
          </p>
        </div>

        {/* Typ transakce */}
        <div className="flex rounded-3xl bg-surface-subtle p-1">
          {(
            [
              "expense",
              "income",
            ] as const
          ).map((itemType) => {
            const isActive =
              type === itemType;

            return (
              <button
                key={itemType}
                type="button"
                onClick={() =>
                  setType(itemType)
                }
                className={cn(
                  "flex-1 rounded-3xl py-2.5",
                  "text-sm font-black",
                  "transition-[background-color,color,box-shadow]",

                  !isActive &&
                    "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

                  isActive &&
                    itemType ===
                      "expense" &&
                    "bg-danger-subtle text-danger shadow-sm",

                  isActive &&
                    itemType ===
                      "income" &&
                    "bg-success-subtle text-success shadow-sm",
                )}
              >
                {itemType ===
                "expense"
                  ? "Výdaj"
                  : "Příjem"}
              </button>
            );
          })}
        </div>

        <Field
          label="Název"
          htmlFor="r-label"
        >
          <input
            id="r-label"
            value={label}
            onChange={(event) =>
              setLabel(
                event.target.value,
              )
            }
            required
            className="
              w-full
              bg-transparent
              font-bold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
            placeholder="Např. Nájem, Netflix..."
          />
        </Field>

        <Field
          label="Částka"
          htmlFor="r-amount"
        >
          <span className="mr-3 text-xl font-black text-foreground-muted">
            Kč
          </span>

          <input
            id="r-amount"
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
            className="
              w-full
              bg-transparent
              text-right text-xl
              font-black
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
            placeholder="0"
          />
        </Field>

        <Field
          label="Kategorie"
          htmlFor="r-category"
        >
          <select
            id="r-category"
            value={categoryId}
            onChange={(event) =>
              setCategoryId(
                event.target.value,
              )
            }
            required
            className="
              w-full
              appearance-none
              bg-transparent
              pr-8
              font-bold
              text-foreground
              outline-none
            "
          >
            <option
              value=""
              disabled
            >
              Vyberte kategorii
            </option>

            {categories.map(
              (category) => (
                <option
                  key={category.id}
                  value={category.id}
                  className="bg-surface text-foreground"
                >
                  {category.name}
                </option>
              ),
            )}
          </select>

          <ChevronDown
            size={20}
            className="
              pointer-events-none
              absolute right-4
              text-foreground-muted
            "
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Opakování"
            htmlFor="r-freq"
          >
            <select
              id="r-freq"
              value={frequency}
              onChange={(event) =>
                setFrequency(
                  event.target
                    .value as RecurrenceFrequency,
                )
              }
              className="
                w-full
                appearance-none
                bg-transparent
                pr-8
                font-bold
                text-foreground
                outline-none
              "
            >
              <option value="daily">
                Denně
              </option>

              <option value="weekly">
                Týdně
              </option>

              <option value="monthly">
                Měsíčně
              </option>

              <option value="yearly">
                Ročně
              </option>
            </select>

            <ChevronDown
              size={20}
              className="
                pointer-events-none
                absolute right-4
                text-foreground-muted
              "
            />
          </Field>

          <Field
            label="Příští platba"
            htmlFor="r-date"
          >
            <input
              id="r-date"
              type="date"
              value={nextDate}
              onChange={(event) =>
                setNextDate(
                  event.target.value,
                )
              }
              required
              className="
                w-full
                bg-transparent
                font-bold
                text-foreground
                outline-none
              "
            />
          </Field>
        </div>

        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={isPending}
          className="mt-2 h-16 text-lg"
        >
          {isPending
            ? "Ukládám..."
            : item
              ? "Uložit změny"
              : "Přidat pravidelnou platbu"}
        </Button>
      </form>
    </Modal>
  );
}