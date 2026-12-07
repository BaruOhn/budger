import Link from "next/link";

import { ChevronRight, Plus, Repeat } from "lucide-react";

import { cn } from "@/lib/utils";

import { recurringDepositLabel } from "../savings-display";
import type { GoalRecurringDeposit } from "../types";

/**
 * Štítek pravidelného vkladu pod částkou v detailu cíle (SAV-6), stejný
 * jako odznak na dlaždici cíle. Vklad se vytváří a upravuje jen
 * v záložce Pravidelné vklady (stejně jako pravidelné platby
 * v Transakcích), štítek tam proto odkazuje.
 */
export default function GoalRecurringDepositLink({
  walletId,
  deposit,
}: {
  walletId: string;
  deposit: GoalRecurringDeposit | null;
}) {
  const text = deposit
    ? deposit.status === "PAUSED"
      ? "Pravidelný vklad pozastaven"
      : recurringDepositLabel(deposit)
    : "Nastavit pravidelný vklad";

  const Icon = deposit ? Repeat : Plus;

  return (
    <Link
      href={`/${walletId}/sporeni/pravidelne`}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5",
        "text-sm font-bold text-foreground-muted transition-colors",
        "hover:bg-surface-hover hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
      )}
    >
      <Icon size={14} aria-hidden="true" className="shrink-0" />

      {/* Čtečka u aktivního vkladu uslyší, o co jde. */}
      {deposit && deposit.status !== "PAUSED" && (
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
