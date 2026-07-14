// src/features/transactions/components/AddTransactionModal.tsx

"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";

import { cn } from "@/lib/utils";

import {
  AddTransactionFormOptions,
  TransactionItem,
  TransactionType,
} from "../types";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TransactionCategoryPicker from "./TransactionCategoryPicker";

import {
  createTransaction,
  updateTransaction,
} from "../actions";

export default function AddTransactionModal({
  isOpen,
  onClose,
  options,
  walletId,
  transactionToEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  options: AddTransactionFormOptions;
  walletId: string;
  transactionToEdit?: TransactionItem | null;
}) {
  const [
    transactionType,
    setTransactionType,
  ] =
    useState<TransactionType>(
      "expense",
    );

  const [
    selectedTags,
    setSelectedTags,
  ] = useState<string[]>([]);

  const availableCategories =
    useMemo(
      () =>
        options.categories.filter(
          (category) =>
            category.type ===
            transactionType,
        ),
      [
        options.categories,
        transactionType,
      ],
    );

  const [amount, setAmount] =
    useState("");

  const [categoryId, setCategoryId] =
    useState("");

  const [note, setNote] =
    useState("");

  const [isPending, startTransition] =
    useTransition();

  const todayLabel =
    new Intl.DateTimeFormat("cs-CZ", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

  useEffect(() => {
    if (
      isOpen &&
      transactionToEdit
    ) {
      setTransactionType(
        transactionToEdit.type,
      );

      setAmount(
        transactionToEdit.rawAmount.toString(),
      );

      setCategoryId(
        transactionToEdit.categoryId,
      );

      setNote(
        transactionToEdit.note || "",
      );

      setSelectedTags(
        transactionToEdit.tagIds,
      );

      return;
    }

    if (isOpen) {
      setTransactionType("expense");
      setAmount("");
      setCategoryId("");
      setNote("");
      setSelectedTags([]);
    }
  }, [
    isOpen,
    transactionToEdit,
  ]);

  const changeTransactionType = (
    type: TransactionType,
  ) => {
    if (type === transactionType) {
      return;
    }

    setTransactionType(type);

    /*
     * Prevent keeping a category that belongs
     * to the previous transaction type.
     */
    setCategoryId("");
  };

  const toggleTag = (
    tagId: string,
  ) => {
    setSelectedTags((current) =>
      current.includes(tagId)
        ? current.filter(
          (id) => id !== tagId,
        )
        : [...current, tagId],
    );
  };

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
        "Zadejte prosím platnou částku.",
      );

      return;
    }

    if (!categoryId) {
      alert(
        "Vyberte prosím kategorii.",
      );

      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          amount: numericAmount,
          type: transactionType,
          categoryId,
          note: note.trim(),
          date: new Date(),
          tagIds: selectedTags,
        };

        if (transactionToEdit) {
          await updateTransaction(
            walletId,
            transactionToEdit.id,
            payload,
          );
        } else {
          await createTransaction(
            walletId,
            payload,
          );
        }

        onClose();
      } catch (error) {
        console.error(
          "Chyba při ukládání transakce:",
          error,
        );

        alert(
          "Při ukládání transakce došlo k chybě.",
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
        {/* Header */}
        <div className="flex flex-col items-center gap-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                {transactionToEdit
                  ? "Upravit transakci"
                  : "Nová transakce"}
              </h2>

              <p className="mt-0.5 text-sm font-bold text-foreground-muted">
                Dnes · {todayLabel}
              </p>
            </div>
          </div>

          {/* Type selector */}
          <div className="flex w-full rounded-3xl bg-surface-subtle p-1">
            <TypeButton
              label="Výdaj"
              type="expense"
              active={
                transactionType ===
                "expense"
              }
              onClick={() =>
                changeTransactionType(
                  "expense",
                )
              }
            />

            <TypeButton
              label="Příjem"
              type="income"
              active={
                transactionType ===
                "income"
              }
              onClick={() =>
                changeTransactionType(
                  "income",
                )
              }
            />
          </div>
        </div>

        {/* Amount */}
        <Field
          label="Částka"
          htmlFor="amount"
        >
          <span className="mr-3 text-3xl font-black text-foreground-muted">
            Kč
          </span>

          <input
            id="amount"
            value={amount}
            onChange={(event) =>
              setAmount(
                event.target.value,
              )
            }
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            required
            className="
              w-full
              bg-transparent
              text-right text-3xl
              font-black
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
          />
        </Field>

        <Field
          label="Kategorie"
          htmlFor="category"
        >
          <TransactionCategoryPicker
            id="category"
            value={categoryId}
            options={
              availableCategories
            }
            onChange={setCategoryId}
          />
        </Field>

        {/* Tags */}
        {options.tags.length > 0 && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-extrabold text-foreground-muted">
              Štítky
            </legend>

            <div className="flex flex-wrap gap-2">
              {options.tags.map(
                (tag) => {
                  const isSelected =
                    selectedTags.includes(
                      tag.id,
                    );

                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={
                        isSelected
                      }
                      onClick={() =>
                        toggleTag(
                          tag.id,
                        )
                      }
                      className={cn(
                        "rounded-full border",
                        "px-4 py-2",
                        "text-sm font-bold",
                        "transition-[background-color,border-color,color,transform]",

                        isSelected
                          ? "border-accent/20 bg-accent-subtle text-foreground"
                          : "border-border bg-surface-subtle text-foreground-muted hover:bg-surface-hover hover:text-foreground",
                      )}
                    >
                      {tag.label}
                    </button>
                  );
                },
              )}
            </div>
          </fieldset>
        )}

        {/* Note */}
        <Field
          label="Poznámka (volitelné)"
          htmlFor="note"
        >
          <textarea
            id="note"
            value={note}
            onChange={(event) =>
              setNote(
                event.target.value,
              )
            }
            rows={2}
            placeholder="Např. oběd s kolegy..."
            className="
              w-full resize-none
              bg-transparent
              py-2
              font-semibold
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
              : transactionToEdit
                ? "Uložit změny"
                : "Uložit transakci"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TypeButton({
  label,
  type,
  active,
  onClick,
}: {
  label: string;
  type: TransactionType;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-1 rounded-3xl",
        "py-2.5",
        "text-sm font-black",
        "transition-[background-color,color,box-shadow]",

        !active &&
        "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

        active &&
        type === "expense" &&
        "bg-danger-subtle text-danger shadow-sm",

        active &&
        type === "income" &&
        "bg-success-subtle text-success shadow-sm",
      )}
    >
      {label}
    </button>
  );
}