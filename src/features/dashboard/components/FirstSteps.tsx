"use client";

import { useState, useTransition } from "react";

import Image from "next/image";
import Link from "next/link";

import { Check, ChevronRight, X } from "lucide-react";

import { HEADING } from "@/components/ui/headings";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import { useAddTransactionModal } from "@/features/transactions/components/useAddTransactionModal";
import { cn } from "@/lib/utils";

import { hideDashboardCard } from "../actions";
import {
  getFirstSteps,
  type FirstStep,
  type FirstStepsState,
} from "../firstSteps";

// Úsek linky průběhu: vyplněný v barvě průběhu, jinak tlumený.
function lineClass(filled: boolean) {
  return filled ? "bg-primary/45" : "bg-border/70";
}

/**
 * První kroky nahoře na Přehledu nové peněženky (UX2-6): Budger
 * uživatele přivítá a strom čtyř kroků ho provede. Kroky spojuje jedna
 * svislá linka, která je zároveň ukazatelem průběhu – vyplní se až ke
 * kolečku kroku s pořadím podle počtu hotových kroků. Hotové kroky se
 * odškrtnou samy podle obsahu peněženky. Strom zmizí po splnění všech
 * kroků, nebo ho uživatel skryje (vrátit ho jde v nastavení peněženky).
 *
 * Rozložení podle šířky stromu (container query – sidebar šířku mění):
 * - od 40 rem linka uprostřed a kroky střídavě vlevo a vpravo;
 * - užší (i mobil) linka vlevo a všechny kroky vpravo od ní.
 *
 * Každý řádek kreslí svůj kus linky (nad kolečkem a pod ním), takže
 * linka navazuje na kolečka vždy přesně, ať je dlaždice jakkoli vysoká.
 *
 * Volně na stránce, ne v kartě. Každý krok je dlaždice klikatelná celá
 * (rozhodnutí 27): transakce otevře okno nové transakce, ostatní vedou
 * na svou stránku. U rozpočtu a spoření nápověda připomene průvodce se
 * žárovkou (NEW-7).
 */
export function FirstSteps({
  walletId,
  state,
}: {
  walletId: string;
  state: FirstStepsState;
}) {
  const [isHidden, setIsHidden] = useState(false);

  const [isPending, startTransition] = useTransition();

  const addTransaction = useAddTransactionModal(walletId);

  if (isHidden) {
    return null;
  }

  const steps = getFirstSteps(walletId, state);

  const doneCount = steps.filter((step) => step.done).length;

  const hide = () => {
    // Strom zmizí hned; uložení proběhne na pozadí (jako u novinek).
    setIsHidden(true);

    startTransition(async () => {
      const result = await hideDashboardCard(walletId, "first-steps");

      // Když se uložení nepovede, strom se vrátí.
      if (!result.ok) {
        setIsHidden(false);
      }
    });
  };

  return (
    <section aria-labelledby="first-steps-title">
      <div className="flex items-center gap-4">
        {/* Budger jako průvodce (maskot aplikace). */}
        <Image
          src="/images/budger_welcome.png"
          alt=""
          width={192}
          height={192}
          className="size-20 shrink-0 md:size-24"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 id="first-steps-title" className={HEADING.section}>
              Vítej v nové peněžence!
            </h2>

            <button
              type="button"
              onClick={hide}
              disabled={isPending}
              title="Kroky vrátíš v nastavení peněženky"
              className="-my-1 inline-flex shrink-0 items-center gap-1 py-1 text-xs font-bold text-foreground-muted transition-colors hover:text-foreground"
            >
              Skrýt
              <X size={14} aria-hidden="true" />
            </button>
          </div>

          <p className="mt-1 text-sm font-medium text-foreground-muted">
            Čtyři kroky a Přehled se začne plnit. Hotové se odškrtnou samy –
            zatím {doneCount} ze {steps.length}.
          </p>
        </div>
      </div>

      <div className="@container/steps mt-4">
        <ol>
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;

            // Linka je vyplněná až ke kolečku kroku č. `doneCount`.
            const topFilled = doneCount >= index + 1;
            const bottomFilled = doneCount >= index + 2;

            // Od 40 rem sudé kroky vlevo od linky, liché vpravo.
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
                 * Kus linky nad kolečkem a pod ním – uprostřed sloupce
                 * kolečka (vlevo 1 rem, od 40 rem v polovině řádku).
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

                {/*
                 * Kolečko na lince: číslo, nebo fajfka u hotového kroku.
                 * Plocha bez obrysu jako dlaždice kroku (obrysy aplikace
                 * nepoužívá); neprůhledná, takže linku pod sebou zakryje.
                 */}
                <span
                  className={cn(
                    "relative z-10 col-start-1 row-start-1 flex size-8 items-center justify-center rounded-full text-xs font-bold",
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
  const titleClassName = cn(
    ITEM_STRETCHED_CLASS,
    "block text-left text-[15px] font-bold text-foreground md:text-base",
  );

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 overflow-hidden rounded-3xl px-4 py-3",
        step.done
          ? "bg-surface/60"
          : "bg-surface transition-colors hover:bg-surface-hover",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {/*
         * Hotový krok je jen text; nehotový je odkaz / tlačítko
         * roztažené přes celou dlaždici.
         */}
        {step.done ? (
          <p className="text-[15px] font-bold text-foreground-muted line-through decoration-foreground-muted/50 md:text-base">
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
          <p className="mt-0.5 text-xs font-medium text-foreground-muted">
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

// Nápověda kroku; část s vedlejším odkazem leží nad roztaženým odkazem.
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
        className="relative z-10 font-bold text-primary hover:underline"
      >
        {step.hintLink.text}
      </Link>
      {after}
    </>
  );
}
