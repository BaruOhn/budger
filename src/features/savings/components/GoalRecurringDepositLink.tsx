import Link from "next/link";

import { ChevronRight, Plus, Repeat } from "lucide-react";

import { cn } from "@/lib/utils";

import { recurringDepositLabel } from "../savings-display";
import type { GoalRecurringDeposit } from "../types";
import { TEXT } from "@/components/ui/typography";

/**
 * Štítek pravidelných vkladů pod částkou v detailu cíle (SAV-6), stejný
 * jako odznak na dlaždici cíle. Vklady se vytváří a upravují jen
 * v záložce Pravidelné vklady (stejně jako pravidelné platby
 * v Transakcích), štítek tam proto odkazuje. Cíl jich může mít víc.
 */
export default function GoalRecurringDepositLink({
  walletId,
  deposits,
}: {
  walletId: string;
  deposits: readonly GoalRecurringDeposit[];
}) {
  const label = recurringDepositLabel(deposits);

  const allPaused =
    deposits.length > 0 &&
    deposits.every((deposit) => deposit.status === "PAUSED");

  const text =
    label === null
      ? "Nastavit pravidelný vklad"
      : allPaused
        ? deposits.length === 1
          ? "Pravidelný vklad pozastaven"
          : "Pravidelné vklady pozastaveny"
        : label;

  const Icon = label === null ? Plus : Repeat;

  return (
    <Link
      href={`/${walletId}/sporeni/pravidelne`}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5",
        TEXT.strong,
        "text-foreground-muted transition-colors",
        "hover:bg-surface-hover hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
      )}
    >
      <Icon size={14} aria-hidden="true" className="shrink-0" />

      {/* Čtečka u aktivního vkladu uslyší, o co jde. */}
      {label !== null && !allPaused && (
        <span className="sr-only">Pravidelný vklad: </span>
      )}

      {text}

      <ChevronRight
        size={14}
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  );
}
