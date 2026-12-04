"use client";

import { useState, useTransition } from "react";

import { CheckCircle2, ChevronDown } from "lucide-react";

import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import SectionHeading from "@/components/ui/SectionHeading";
import { setBudgetPinned } from "@/features/budgets/actions";
import { setSavingsGoalPinned } from "@/features/savings/actions";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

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

  /*
   * Vlastní šipka místo šipky prohlížeče: dlouhý text („Automaticky
   * (naposledy upravený)“) pod ni vjížděl. Text má vpravo místo
   * a zkrátí se na „…“ (N2).
   */
  const selectClassName =
    "w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent py-1 pr-8 font-bold text-foreground outline-none disabled:cursor-wait disabled:opacity-60";

  const selectChevron = (
    <ChevronDown
      size={18}
      aria-hidden="true"
      className="pointer-events-none -ml-6 shrink-0 text-foreground-muted"
    />
  );

  return (
    <section>
      {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
      <SectionHeading
        title="Připnuto na Přehled"
        className="mb-0 min-h-15 py-4"
      />

      <Card as="div" edge="bleed" className="grid gap-4 md:grid-cols-2">
        <Field
          label={`Rozpočet (${monthLabel})`}
          htmlFor="pinned-budget"
          description="Bez výběru se ukáže první rozpočet měsíce. Jiný měsíc připneš na stránce Rozpočty."
        >
          <select
            id="pinned-budget"
            value={pinnedBudgetId ?? AUTOMATIC}
            disabled={isPending || budgets.length === 0}
            onChange={(event) =>
              changePin(event.target.value, pinnedBudgetId, (id, pinned) =>
                setBudgetPinned(walletId, id, pinned),
              )
            }
            className={selectClassName}
          >
            <option value={AUTOMATIC}>
              {budgets.length === 0
                ? "V tomto měsíci nemáš rozpočet"
                : "Automaticky (první rozpočet)"}
            </option>

            {budgets.map((budget) => (
              <option key={budget.id} value={budget.id}>
                {budget.name}
              </option>
            ))}
          </select>

          {selectChevron}
        </Field>

        <Field
          label="Cíl spoření"
          htmlFor="pinned-goal"
          description="Bez výběru se ukáže naposledy upravený cíl."
        >
          <select
            id="pinned-goal"
            value={pinnedGoalId ?? AUTOMATIC}
            disabled={isPending || goals.length === 0}
            onChange={(event) =>
              changePin(event.target.value, pinnedGoalId, (id, pinned) =>
                setSavingsGoalPinned(walletId, id, pinned),
              )
            }
            className={selectClassName}
          >
            <option value={AUTOMATIC}>
              {goals.length === 0
                ? "Zatím nemáš cíl spoření"
                : "Automaticky (naposledy upravený)"}
            </option>

            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </select>

          {selectChevron}
        </Field>

        <p
          aria-live="polite"
          className={cn(
            "flex min-h-6 items-center gap-2 text-sm font-bold md:col-span-2",
            feedback?.type === "success" && "text-success",
            feedback?.type === "error" && "text-danger",
          )}
        >
          {feedback?.type === "success" && (
            <CheckCircle2 size={17} aria-hidden />
          )}

          {feedback?.message}
        </p>
      </Card>
    </section>
  );
}
