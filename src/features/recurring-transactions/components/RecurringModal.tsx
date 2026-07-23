"use client";

import {
  useMemo,
  useState,
  useTransition,
  type FormEvent,
} from "react";

import {
  ChevronDown,
} from "lucide-react";

import Modal from "@/components/ui/Modal";

import {
  Button,
} from "@/components/ui/Button";

import {
  Field,
} from "@/components/ui/Field";

import {
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
  isDateOnlyString,
} from "@/lib/dateOnly";

import {
  HISTORY_TIME_ZONE,
} from "@/lib/history/period";

import {
  cn,
} from "@/lib/utils";

import type {
  CategorySelectOption,
  RecurrenceFrequency,
  RecurringTransaction,
  RecurringTransactionType,
  SaveRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from "../types";

import {
  createRecurringTransaction,
  updateRecurringTransaction,
} from "../actions";

const frequencyLabels:
  Record<
    RecurrenceFrequency,
    string
  > = {
    daily:
      "Denně",

    weekly:
      "Týdně",

    monthly:
      "Měsíčně",

    yearly:
      "Ročně",
  };

function formatDateOnly(
  value: string,
): string {
  if (
    !isDateOnlyString(
      value,
    )
  ) {
    return value;
  }

  return dateOnlyToUtcDate(
    value,
  ).toLocaleDateString(
    "cs-CZ",
    {
      day:
        "numeric",

      month:
        "numeric",

      year:
        "numeric",

      timeZone:
        "UTC",
    },
  );
}

export default function RecurringModal({
  isOpen,
  onClose,
  onReschedule,
  item,
  walletId,
  categories,
}: {
  isOpen: boolean;
  onClose: () => void;

  onReschedule: (
    item: RecurringTransaction,
  ) => void;

  item?:
    | RecurringTransaction
    | null;

  walletId: string;
  categories: CategorySelectOption[];
}) {
  const isEditing =
    item !== null &&
    item !== undefined;

  const today =
    dateToDateOnlyInTimeZone(
      new Date(),
      HISTORY_TIME_ZONE,
    );

  const defaultExpenseCategory =
    categories.find(
      (category) =>
        category.type ===
        "expense",
    );

  /*
   * Komponenta se při každém otevření nově
   * připojí díky podmíněnému vykreslení
   * a key v RecurringClientPage.
   */
  const [
    label,
    setLabel,
  ] =
    useState(
      item?.label ??
      "",
    );

  const [
    amount,
    setAmount,
  ] =
    useState(
      item
        ? Math.abs(
            item.amount,
          ).toString()
        : "",
    );

  const [
    type,
    setType,
  ] =
    useState<RecurringTransactionType>(
      item?.type ??
      "expense",
    );

  const [
    frequency,
    setFrequency,
  ] =
    useState<RecurrenceFrequency>(
      item?.frequency ??
      "monthly",
    );

  const [
    categoryId,
    setCategoryId,
  ] =
    useState(
      item?.categoryId ??
      defaultExpenseCategory
        ?.id ??
      "",
    );

  const [
    nextDate,
    setNextDate,
  ] =
    useState(
      item?.nextDate ??
      today,
    );

  const [
    endsAt,
    setEndsAt,
  ] =
    useState(
      item?.endsAt ??
      "",
    );

  const [
    isPending,
    startTransition,
  ] =
    useTransition();

  const availableCategories =
    useMemo(
      () =>
        categories.filter(
          (category) =>
            category.type ===
            type,
        ),
      [
        categories,
        type,
      ],
    );

  const changeType = (
    nextType: RecurringTransactionType,
  ) => {
    setType(
      nextType,
    );

    const firstMatchingCategory =
      categories.find(
        (category) =>
          category.type ===
          nextType,
      );

    setCategoryId(
      firstMatchingCategory
        ?.id ??
      "",
    );
  };

  const handleSubmit = (
    event:
      FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const numericAmount =
      Number(
        amount,
      );

    if (
      !label.trim() ||
      !Number.isFinite(
        numericAmount,
      ) ||
      numericAmount <=
        0 ||
      !categoryId ||
      (
        !isEditing &&
        !nextDate
      )
    ) {
      alert(
        "Vyplňte prosím všechna povinná pole platnou hodnotou.",
      );

      return;
    }

    if (
      !isEditing &&
      !isDateOnlyString(
        nextDate,
      )
    ) {
      alert(
        "Vyberte platné datum prvního výskytu.",
      );

      return;
    }

    if (
      endsAt &&
      !isDateOnlyString(
        endsAt,
      )
    ) {
      alert(
        "Vyberte platné datum ukončení.",
      );

      return;
    }

    if (
      !isEditing &&
      endsAt &&
      endsAt <
        nextDate
    ) {
      alert(
        "Datum ukončení nesmí být před prvním výskytem.",
      );

      return;
    }

    if (
      item &&
      endsAt &&
      endsAt <
        item.anchorDate
    ) {
      alert(
        "Datum ukončení nesmí být před prvním výskytem plánu.",
      );

      return;
    }

    startTransition(
      async () => {
        try {
          if (item) {
            const payload:
              UpdateRecurringTransactionInput = {
                name:
                  label.trim(),

                amount:
                  numericAmount,

                type,

                categoryId,

                endsAt:
                  endsAt
                    ? endsAt
                    : null,
              };

            await updateRecurringTransaction(
              walletId,
              item.id,
              payload,
            );
          } else {
            if (
              !isDateOnlyString(
                nextDate,
              )
            ) {
              throw new Error(
                "Chybí platné datum prvního výskytu.",
              );
            }

            const payload:
              SaveRecurringTransactionInput = {
                name:
                  label.trim(),

                amount:
                  numericAmount,

                type,

                frequency,

                categoryId,

                nextDate,

                endsAt:
                  endsAt
                    ? endsAt
                    : null,
              };

            await createRecurringTransaction(
              walletId,
              payload,
            );
          }

          onClose();
        } catch (error) {
          alert(
            error instanceof Error &&
              error.message
              ? error.message
              : "Při ukládání došlo k chybě.",
          );
        }
      },
    );
  };

  return (
    <Modal
      isOpen={
        isOpen
      }
      onClose={
        onClose
      }
    >
      <form
        onSubmit={
          handleSubmit
        }
        className="mx-auto flex w-full max-w-lg flex-col gap-8"
      >
        <div className="text-center">
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            {item
              ? "Upravit platbu"
              : "Nová pravidelná platba"}
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            {item
              ? "Upravte údaje platby. Harmonogram se mění samostatně."
              : "Nastavte částku, interval a první výskyt platby."}
          </p>
        </div>

        <div className="flex rounded-3xl bg-surface-subtle p-1">
          {(
            [
              "expense",
              "income",
            ] as const
          ).map(
            (
              itemType,
            ) => {
              const isActive =
                type ===
                itemType;

              return (
                <button
                  key={
                    itemType
                  }
                  type="button"
                  onClick={() =>
                    changeType(
                      itemType,
                    )
                  }
                  disabled={
                    isPending
                  }
                  className={cn(
                    "flex-1 rounded-3xl py-2.5",
                    "text-sm font-black",
                    "transition-[background-color,color,box-shadow]",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-60",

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
            },
          )}
        </div>

        <Field
          label="Název"
          htmlFor="r-label"
        >
          <input
            id="r-label"
            value={
              label
            }
            onChange={(
              event,
            ) =>
              setLabel(
                event.target.value,
              )
            }
            disabled={
              isPending
            }
            required
            className="
              w-full
              bg-transparent
              font-bold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
            placeholder="Např. Nájem, Spotify..."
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
            value={
              amount
            }
            onChange={(
              event,
            ) =>
              setAmount(
                event.target.value,
              )
            }
            disabled={
              isPending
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
              disabled:cursor-not-allowed
              disabled:opacity-60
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
            value={
              categoryId
            }
            onChange={(
              event,
            ) =>
              setCategoryId(
                event.target.value,
              )
            }
            disabled={
              isPending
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
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            <option
              value=""
              disabled
            >
              Vyberte kategorii
            </option>

            {availableCategories.map(
              (
                category,
              ) => (
                <option
                  key={
                    category.id
                  }
                  value={
                    category.id
                  }
                  className="bg-surface text-foreground"
                >
                  {
                    category.name
                  }
                </option>
              ),
            )}
          </select>

          <ChevronDown
            size={
              20
            }
            aria-hidden
            className="
              pointer-events-none
              absolute right-4
              text-foreground-muted
            "
          />
        </Field>

        {item ? (
          <div
            className="
              rounded-3xl
              bg-surface-subtle
              px-5 py-4
            "
          >
            <p className="text-xs font-black uppercase tracking-wider text-foreground-muted">
              Harmonogram
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-black text-foreground">
                  {
                    frequencyLabels[
                      item.frequency
                    ]
                  }
                </p>

                <p className="mt-1 text-sm font-medium text-foreground-muted">
                  Další výskyt{" "}
                  {formatDateOnly(
                    item.nextDate,
                  )}
                </p>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  onReschedule(
                    item,
                  )
                }
                disabled={
                  isPending
                }
              >
                Změnit harmonogram
              </Button>
            </div>

            <p className="mt-4 text-xs font-medium text-foreground-muted">
              Harmonogram se mění samostatně,
              aby nevznikly duplicitní transakce.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Opakování"
              htmlFor="r-freq"
            >
              <select
                id="r-freq"
                value={
                  frequency
                }
                onChange={(
                  event,
                ) =>
                  setFrequency(
                    event.target
                      .value as RecurrenceFrequency,
                  )
                }
                disabled={
                  isPending
                }
                className="
                  w-full
                  appearance-none
                  bg-transparent
                  pr-8
                  font-bold
                  text-foreground
                  outline-none
                  disabled:cursor-not-allowed
                  disabled:opacity-60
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
                size={
                  20
                }
                aria-hidden
                className="
                  pointer-events-none
                  absolute right-4
                  text-foreground-muted
                "
              />
            </Field>

            <Field
              label="První výskyt"
              htmlFor="r-date"
            >
              <input
                id="r-date"
                type="date"
                value={
                  nextDate
                }
                onChange={(
                  event,
                ) =>
                  setNextDate(
                    event.target.value,
                  )
                }
                disabled={
                  isPending
                }
                required
                className="
                  w-full
                  bg-transparent
                  font-bold
                  text-foreground
                  outline-none
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />
            </Field>
          </div>
        )}

        <Field
          label="Datum ukončení (volitelné)"
          htmlFor="r-ends-at"
        >
          <input
            id="r-ends-at"
            type="date"
            min={
              item
                ? item.anchorDate
                : nextDate
            }
            value={
              endsAt
            }
            onChange={(
              event,
            ) =>
              setEndsAt(
                event.target.value,
              )
            }
            disabled={
              isPending
            }
            className="
              w-full
              bg-transparent
              font-bold
              text-foreground
              outline-none
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          />
        </Field>

        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={
            isPending
          }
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