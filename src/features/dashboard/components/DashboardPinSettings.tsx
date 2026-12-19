"use client";

import { useId, useState, useTransition } from "react";

import Link from "next/link";

import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  PiggyBank,
  Target,
  type LucideIcon,
} from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import OptionList, { type OptionListItem } from "@/components/ui/OptionList";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { setBudgetPinned } from "@/features/budgets/actions";
import { setSavingsGoalPinned } from "@/features/savings/actions";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface PinOption {
  id: string;
  name: string;
  pinned: boolean;
}

// Hodnota „bez připnutí“ v rozbalovacím seznamu.
const AUTOMATIC = "";

/**
 * Výběr rozpočtu a cíle spoření zobrazených na Přehledu (rozhodnutí 20).
 * Dělá totéž co připínáček na stránkách Rozpočty a Spoření; změna se
 * uloží hned po výběru.
 */
export default function DashboardPinSettings({
  walletId,
  monthLabel,
  budgets,
  goals,
}: {
  walletId: string;

  // Rozpočty jsou měsíční; tady se vybírá pro aktuální měsíc.
  monthLabel: string;
  budgets: PinOption[];
  goals: PinOption[];
}) {
  const [isPending, startTransition] = useTransition();

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const pinnedBudgetId = budgets.find((budget) => budget.pinned)?.id;
  const pinnedGoalId = goals.find((goal) => goal.pinned)?.id;

  /*
   * Výběr položky ji připne (jiná se odepne na serveru), volba
   * „Automaticky“ odepne dosud připnutou položku.
   */
  const changePin = (
    selectedId: string,
    currentId: string | undefined,
    setPinned: (id: string, pinned: boolean) => Promise<ActionResult>,
  ) => {
    setFeedback(null);

    startTransition(async () => {
      const result =
        selectedId === AUTOMATIC
          ? currentId
            ? await setPinned(currentId, false)
            : ({ ok: true, data: undefined } as const)
          : await setPinned(selectedId, true);

      setFeedback(
        result.ok
          ? { type: "success", message: "Výběr pro Přehled byl uložen." }
          : { type: "error", message: result.error },
      );
    });
  };

  return (
    <section>
      {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
      <SectionHeading
        title="Připnuto na Přehled"
        className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
      />

      {/*
       * Řádky jako na záložkách Kategorie a Štítky; vpravo aktuální
       * volba, klik otevře nabídku (stejná jako výběry v importu).
       */}
      <ul className="divide-y divide-border overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface">
        <PinRow
          icon={Target}
          title={`Rozpočet (${monthLabel})`}
          description="Bez výběru se ukáže první rozpočet měsíce. Jiný měsíc připneš na stránce Rozpočty."
          menuLabel="Připnutý rozpočet"
          value={pinnedBudgetId ?? AUTOMATIC}
          disabled={isPending}
          emptyLink={
            budgets.length === 0
              ? {
                  href: `/${walletId}/rozpocty`,
                  label: "Vytvořit rozpočet",
                  description: "V tomto měsíci zatím nemáš rozpočet.",
                }
              : null
          }
          options={[
            { value: AUTOMATIC, label: "Automaticky (první rozpočet)" },
            ...budgets.map((budget) => ({
              value: budget.id,
              label: budget.name,
            })),
          ]}
          onChange={(selectedId) =>
            changePin(selectedId, pinnedBudgetId, (id, pinned) =>
              setBudgetPinned(walletId, id, pinned),
            )
          }
        />

        <PinRow
          icon={PiggyBank}
          title="Cíl spoření"
          description="Bez výběru se ukáže naposledy upravený cíl."
          menuLabel="Připnutý cíl spoření"
          value={pinnedGoalId ?? AUTOMATIC}
          disabled={isPending}
          emptyLink={
            goals.length === 0
              ? {
                  href: `/${walletId}/sporeni`,
                  label: "Vytvořit cíl",
                  description: "Zatím nemáš žádný cíl spoření.",
                }
              : null
          }
          options={[
            { value: AUTOMATIC, label: "Automaticky (naposledy upravený)" },
            ...goals.map((goal) => ({ value: goal.id, label: goal.name })),
          ]}
          onChange={(selectedId) =>
            changePin(selectedId, pinnedGoalId, (id, pinned) =>
              setSavingsGoalPinned(walletId, id, pinned),
            )
          }
        />
      </ul>

      {/* Hláška zabírá místo, jen když nějaká je. */}
      <p
        aria-live="polite"
        className={cn(
          TEXT.strong,
          feedback && "mt-3 flex items-center gap-2 px-4 md:px-6",
          feedback?.type === "success" && "text-success",
          feedback?.type === "error" && "text-danger",
        )}
      >
        {feedback?.type === "success" && <CheckCircle2 size={17} aria-hidden />}

        {feedback?.message}
      </p>
    </section>
  );
}

// Odkaz místo výběru, když není co připnout (žádný rozpočet či cíl).
interface PinEmptyLink {
  href: string;
  label: string;
  description: string;
}

// Řádek jako na záložkách Kategorie a Štítky (tlačítko i odkaz).
const ROW_CLASS = cn(
  "group flex w-full items-center gap-4 px-4 py-4 text-left md:px-6",
  "transition-colors hover:bg-surface-hover",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
);

/**
 * Řádek připnutí: ikona, název a vysvětlení vlevo, aktuální volba
 * vpravo. Celý řádek je tlačítko, které otevře nabídku. Když není co
 * vybrat (`emptyLink`), je řádek odkazem na stránku, kde se rozpočet
 * nebo cíl vytvoří – místo vypnutého tlačítka.
 */
function PinRow({
  icon: Icon,
  title,
  description,
  menuLabel,
  value,
  options,
  disabled,
  emptyLink,
  onChange,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  menuLabel: string;
  value: string;
  options: readonly OptionListItem<string>[];
  disabled: boolean;
  emptyLink: PinEmptyLink | null;
  onChange: (value: string) => void;
}) {
  const selected = options.find((option) => option.value === value);

  const titleId = useId();

  const rowText = (rowDescription: string, rowValue?: string) => (
    <>
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-subtle text-primary"
      >
        <Icon size={20} />
      </span>

      <span className="min-w-0 flex-1">
        <span
          id={titleId}
          className={cn(TEXT.item, "block break-words text-foreground")}
        >
          {title}
        </span>

        <span className={cn(TEXT.text, "mt-0.5 block text-foreground-muted")}>
          {rowDescription}
        </span>

        {/*
         * Na úzké obrazovce je vybraná hodnota pod popisem – vpravo by
         * zúžila název a popis na sloupec po jednom slově (FE-1).
         */}
        {rowValue && (
          <span
            className={cn(
              TEXT.strong,
              "mt-1.5 block break-words text-foreground sm:hidden",
            )}
          >
            {rowValue}
          </span>
        )}
      </span>
    </>
  );

  if (emptyLink) {
    return (
      <li>
        <Link href={emptyLink.href} className={ROW_CLASS}>
          {rowText(emptyLink.description)}

          <span className={cn(TEXT.strong, "shrink-0 text-primary")}>
            {emptyLink.label}
          </span>

          <ChevronRight
            size={20}
            aria-hidden="true"
            className="shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </li>
    );
  }

  return (
    <li>
      <InlinePicker
        label={menuLabel}
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            disabled={disabled}
            aria-labelledby={titleId}
            aria-describedby={`${titleId}-value`}
            className={cn(
              ROW_CLASS,
              "disabled:cursor-not-allowed disabled:hover:bg-transparent",
            )}
          >
            {rowText(description, selected?.label)}

            {/* Od `sm` vpravo; popis pro čtečku platí i skrytý. */}
            <span
              id={`${titleId}-value`}
              className={cn(
                TEXT.strong,
                "hidden max-w-[45%] shrink-0 break-words text-right text-foreground sm:block",
              )}
            >
              {selected?.label}
            </span>

            <ChevronDown
              size={20}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted"
            />
          </button>
        )}
      >
        {(close) => (
          <OptionList
            compact
            ariaLabel={menuLabel}
            options={options}
            value={value}
            onChange={(next) => {
              onChange(next);
              close();
            }}
          />
        )}
      </InlinePicker>
    </li>
  );
}
