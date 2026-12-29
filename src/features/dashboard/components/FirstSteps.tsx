"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, X } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT, TEXT_LINK_CLASS } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { useAddTransactionModal } from "@/features/transactions/components/use-add-transaction-modal";
import { cn } from "@/lib/utils";

import { hideDashboardCard } from "../actions";
import {
  getFirstSteps,
  type FirstStep,
  type FirstStepsState,
} from "../first-steps";
import { DASHBOARD_SMALL_LINK_CLASS } from "./card-link";

function lineClass(filled: boolean) {
  return filled ? "bg-primary/45" : "bg-border/70";
}

/**
 * Vykreslí První kroky nové peněženky: maskot uživatele přivítá a strom
 * čtyř kroků ho provede. Svislá linka mezi kroky je zároveň ukazatelem
 * průběhu, vyplní se do počtu hotových kroků.
 *
 * Od šířky 40 rem je linka uprostřed a kroky střídavě vlevo a vpravo,
 * na užší ploše je linka vlevo. Řídíme se šířkou stromu, ne okna,
 * protože ji mění i postranní panel.
 */
export default function FirstSteps({
  walletId,
  state,
}: {
  walletId: string;
  state: FirstStepsState;
}) {
  const [isHidden, setIsHidden] = useState(false);
  const { run, isPending } = useServerAction();
  const addTransaction = useAddTransactionModal(walletId);

  if (isHidden) {
    return null;
  }

  const steps = getFirstSteps(walletId, state);
  const doneCount = steps.filter((step) => step.done).length;

  // Strom skryjeme hned a uložíme na pozadí. Když uložení selže, ohlásíme to a strom vrátíme.
  const hide = async () => {
    setIsHidden(true);

    const isSaved = await run(
      () => hideDashboardCard(walletId, "first-steps"),
      { errorTitle: "První kroky se nepodařilo skrýt" },
    );

    if (!isSaved) {
      setIsHidden(false);
    }
  };

  return (
    <section aria-labelledby="first-steps-title">
      <div className="flex items-center gap-4">
        <Image
          src="/images/budger_welcome.png"
          alt=""
          width={192}
          height={192}
          className="size-20 shrink-0 md:size-24"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 id="first-steps-title" className={TEXT.heading}>
              Vítej v nové peněžence!
            </h2>

            <button
              type="button"
              onClick={hide}
              disabled={isPending}
              title="Kroky vrátíš v nastavení peněženky"
              className={cn(DASHBOARD_SMALL_LINK_CLASS, "-my-1 py-1")}
            >
              Skrýt
              <X size={14} aria-hidden="true" />
            </button>
          </div>

          <p className={cn(TEXT.text, "mt-1 text-foreground-muted")}>
            Projdi čtyři kroky a Přehled se ti začne plnit. Co máš hotové, se
            odškrtne samo.
          </p>
        </div>
      </div>

      <div className="@container/steps mt-4">
        <ol>
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;

            // Linku vyplníme až ke kolečku kroku s pořadím `doneCount`.
            const topFilled = doneCount >= index + 1;
            const bottomFilled = doneCount >= index + 2;
            const onLeft = index % 2 === 0;

            return (
              <li
                key={step.id}
                className={cn(
                  "relative grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 py-2",
                  "@[40rem]/steps:grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] @[40rem]/steps:gap-x-4",
                )}
              >
                {/*
                 * Každý řádek kreslí svůj kus linky nad kolečkem a pod ním,
                 * takže linka na kolečka navazuje, ať je dlaždice jakkoli vysoká.
                 */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 left-4 h-1/2 w-px -translate-x-1/2 @[40rem]/steps:left-1/2",
                    lineClass(topFilled),
                  )}
                />

                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1/2 left-4 h-1/2 w-px -translate-x-1/2 @[40rem]/steps:left-1/2",
                      lineClass(bottomFilled),
                    )}
                  />
                )}

                {/* Neprůhledné kolečko linku pod sebou zakryje. */}
                <span
                  className={cn(
                    TEXT.caption,
                    "relative z-10 font-bold col-start-1 row-start-1 flex size-8 items-center justify-center rounded-full",
                    "@[40rem]/steps:col-start-2",
                    step.done
                      ? "bg-primary-subtle text-primary"
                      : "bg-surface text-foreground-muted",
                  )}
                >
                  {step.done ? (
                    <Check size={14} strokeWidth={3} aria-label="Hotovo" />
                  ) : (
                    index + 1
                  )}
                </span>

                <FirstStepTile
                  step={step}
                  className={cn(
                    "col-start-2 row-start-1",
                    onLeft
                      ? "@[40rem]/steps:col-start-1"
                      : "@[40rem]/steps:col-start-3",
                  )}
                  onAddTransaction={
                    step.id === "transaction" ? addTransaction.open : undefined
                  }
                  isLoading={
                    step.id === "transaction" && addTransaction.isLoading
                  }
                />
              </li>
            );
          })}
        </ol>
      </div>

      {addTransaction.modal}
    </section>
  );
}

function FirstStepTile({
  step,
  className,
  onAddTransaction,
  isLoading,
}: {
  step: FirstStep;
  className?: string;
  onAddTransaction?: () => void;
  isLoading: boolean;
}) {
  const titleClassName = cn(ITEM_STRETCHED_CLASS, TEXT.item, "block text-left");

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 overflow-hidden rounded-surface px-4 py-3",
        step.done
          ? "bg-surface/60"
          : "bg-surface transition-colors hover:bg-surface-hover",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {/* Nehotový krok je odkaz nebo tlačítko roztažené přes celou dlaždici. */}
        {step.done ? (
          <p
            className={cn(
              TEXT.item,
              "text-foreground-muted line-through decoration-foreground-muted/50",
            )}
          >
            {step.title}
          </p>
        ) : onAddTransaction ? (
          <button
            type="button"
            onClick={onAddTransaction}
            disabled={isLoading}
            aria-busy={isLoading}
            className={titleClassName}
          >
            {isLoading ? "Načítám…" : step.title}
          </button>
        ) : (
          <Link href={step.href} className={titleClassName}>
            {step.title}
          </Link>
        )}

        {!step.done && (
          <p className={cn(TEXT.caption, "mt-0.5")}>
            <StepHint step={step} />
          </p>
        )}
      </div>

      {!step.done && (
        <ChevronRight
          size={16}
          aria-hidden="true"
          className="shrink-0 text-foreground-muted"
        />
      )}
    </div>
  );
}

// Vedlejší odkaz v nápovědě leží nad roztaženým odkazem dlaždice (`relative z-10`).
function StepHint({ step }: { step: FirstStep }) {
  if (!step.hintLink) {
    return step.hint;
  }

  const [before, after] = step.hint.split(step.hintLink.text);

  return (
    <>
      {before}
      <Link
        href={step.hintLink.href}
        className={cn(TEXT_LINK_CLASS, "relative z-10 font-bold")}
      >
        {step.hintLink.text}
      </Link>
      {after}
    </>
  );
}
