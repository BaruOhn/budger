"use client";

import {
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

import {
  rescheduleRecurringTransaction,
} from "../actions";

import type {
  RecurrenceFrequency,
  RecurringTransaction,
  RescheduleRecurringTransactionInput,
} from "../types";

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

export default function RescheduleRecurringModal({
  item,
  walletId,
  onClose,
  onSaved,
}: {
  item: RecurringTransaction;
  walletId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const today =
    dateToDateOnlyInTimeZone(
      new Date(),
      HISTORY_TIME_ZONE,
    );

  const [
    frequency,
    setFrequency,
  ] =
    useState<RecurrenceFrequency>(
      item.frequency,
    );

  /*
   * Pozastavený plán může mít nextDate
   * v minulosti. Předvyplníme nejdříve dnešek.
   */
  const [
    nextDate,
    setNextDate,
  ] =
    useState(
      item.nextDate <
        today
        ? today
        : item.nextDate,
    );

  const [
    isPending,
    startTransition,
  ] =
    useTransition();

  const handleSubmit = (
    event:
      FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (
      !isDateOnlyString(
        nextDate,
      )
    ) {
      alert(
        "Vyberte platné datum.",
      );

      return;
    }

    if (
      nextDate <
      today
    ) {
      alert(
        "Nový harmonogram nemůže začínat v minulosti.",
      );

      return;
    }

    if (
      item.endsAt &&
      nextDate >
        item.endsAt
    ) {
      alert(
        "Nový první výskyt nemůže být později než datum ukončení plánu.",
      );

      return;
    }

    startTransition(
      async () => {
        try {
          const payload:
            RescheduleRecurringTransactionInput = {
              frequency,
              nextDate,
            };

          await rescheduleRecurringTransaction(
            walletId,
            item.id,
            payload,
          );

          onSaved();
        } catch (error) {
          alert(
            error instanceof Error &&
              error.message
              ? error.message
              : "Harmonogram se nepodařilo změnit.",
          );
        }
      },
    );
  };

  return (
    <Modal
      isOpen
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
            Změnit harmonogram
          </h2>

          <p className="mt-2 text-sm font-medium text-foreground-muted">
            Historie platby „
            {item.label}
            “ zůstane zachována.
          </p>
        </div>

        <Field
          label="Opakování"
          htmlFor="reschedule-frequency"
        >
          <select
            id="reschedule-frequency"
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
            className={cn(
              "w-full appearance-none",
              "bg-transparent pr-8",
              "font-bold text-foreground",
              "outline-none",
              "disabled:cursor-not-allowed",
              "disabled:opacity-60",
            )}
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
          label="První výskyt nového harmonogramu"
          htmlFor="reschedule-date"
        >
          <input
            id="reschedule-date"
            type="date"
            min={
              today
            }
            max={
              item.endsAt ??
              undefined
            }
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

        {item.endsAt && (
          <p className="text-sm font-medium text-foreground-muted">
            Plán má nastavené datum ukončení{" "}
            <strong>
              {formatDateOnly(
                item.endsAt,
              )}
            </strong>
            . Nový první výskyt nesmí být
            později.
          </p>
        )}

        <p className="rounded-3xl bg-primary-subtle px-4 py-3 text-sm font-medium text-primary">
          Již vytvořené transakce a jejich
          historie se nezmění ani znovu
          nevytvoří.
        </p>

        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={
            isPending
          }
          className="h-16 text-lg"
        >
          {isPending
            ? "Ukládám..."
            : "Uložit nový harmonogram"}
        </Button>
      </form>
    </Modal>
  );
}