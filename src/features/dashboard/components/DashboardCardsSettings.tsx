"use client";

import { useState, useTransition } from "react";

import {
  ChartBarBig,
  ChartColumn,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  PiggyBank,
  Scale,
  Target,
  type LucideIcon,
} from "lucide-react";

import SectionHeading from "@/components/ui/SectionHeading";

import { cn } from "@/lib/utils";

import { updateHiddenDashboardCards } from "../actions";

import { DASHBOARD_CARDS, type DashboardCardId } from "../dashboardCards";

// Rozpočet a Cíl spoření mají stejnou ikonu jako v menu.
const CARD_ICONS: Record<DashboardCardId, LucideIcon> = {
  trend: ChartColumn,
  "expense-categories": ChartBarBig,
  "month-summary": Scale,
  budget: Target,
  "savings-goal": PiggyBank,
  tip: Lightbulb,
};

type Feedback =
  { type: "success"; message: string } | { type: "error"; message: string };

interface DashboardCardsSettingsProps {
  walletId: string;
  initialHiddenCards: DashboardCardId[];
}

/**
 * Výběr karet zobrazených na Přehledu.
 *
 * Seznam vypadá stejně jako seznamy na stránkách Kategorie a Štítky.
 * Kliknutí na oko se uloží hned, stejně jako připnutí nad ním
 * (rozhodnuto 4. 12. 2026, N2 – dřív se ukládalo tlačítkem).
 */
export default function DashboardCardsSettings({
  walletId,
  initialHiddenCards,
}: DashboardCardsSettingsProps) {
  const [hiddenCards, setHiddenCards] = useState(initialHiddenCards);

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [isPending, startTransition] = useTransition();

  const toggleCard = (id: DashboardCardId) => {
    const previous = hiddenCards;

    const next = previous.includes(id)
      ? previous.filter((hiddenId) => hiddenId !== id)
      : [...previous, id];

    // Přepne se hned; při chybě se vrátí zpět.
    setHiddenCards(next);
    setFeedback(null);

    startTransition(async () => {
      const result = await updateHiddenDashboardCards(walletId, next);

      if (!result.ok) {
        setHiddenCards(previous);
        setFeedback({ type: "error", message: result.error });

        return;
      }

      setFeedback({
        type: "success",
        message: "Karty na Přehledu byly uloženy.",
      });
    });
  };

  return (
    <section>
      {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
      <SectionHeading
        title="Karty na Přehledu"
        className="mb-0 min-h-15 py-4"
      />

      <ul className="divide-y divide-border overflow-hidden rounded-l-3xl bg-surface">
        {DASHBOARD_CARDS.map((card) => {
          const isVisible = !hiddenCards.includes(card.id);

          const CardIcon = CARD_ICONS[card.id];

          const ToggleIcon = isVisible ? Eye : EyeOff;

          return (
            <li
              key={card.id}
              className={cn(
                "flex items-center justify-between gap-4",
                "px-4 py-4 md:px-6",
                "transition-colors",
                // Skrytý řádek je ztlumený jako archivované kategorie.
                isVisible ? "hover:bg-surface-hover" : "bg-surface-subtle",
              )}
            >
              <div className="flex min-w-0 items-center gap-4">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center",
                    "rounded-2xl transition-colors",
                    isVisible
                      ? "bg-primary-subtle text-primary"
                      : "bg-surface-active text-foreground-muted",
                  )}
                >
                  <CardIcon size={20} />
                </span>

                <div className="min-w-0">
                  <p
                    className={cn(
                      "truncate text-base font-bold",
                      isVisible ? "text-foreground" : "text-foreground-muted",
                    )}
                  >
                    {card.name}
                  </p>

                  <p className="mt-0.5 text-sm font-medium text-foreground-muted">
                    {card.description}
                  </p>
                </div>
              </div>

              {/*
               * aria-pressed: čtečka obrazovky oznámí, zda je karta
               * zapnutá (zobrazená), stejně jako u přepínače. Během
               * ukládání jsou přepínače vypnuté, aby rychlé kliknutí
               * za sebou neposlalo zastaralý stav.
               */}
              <button
                type="button"
                aria-pressed={isVisible}
                aria-label={`Zobrazit na Přehledu: ${card.name}`}
                disabled={isPending}
                onClick={() => toggleCard(card.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2",
                  "rounded-full px-3 py-2",
                  "text-sm font-black",
                  "transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                  "disabled:cursor-wait disabled:opacity-60",
                  isVisible
                    ? "text-primary hover:bg-primary-subtle"
                    : "text-foreground-muted hover:bg-surface-hover hover:text-foreground",
                )}
              >
                <ToggleIcon size={18} aria-hidden="true" />

                {/* Na úzké obrazovce zůstane jen ikona oka. */}
                <span className="hidden sm:inline">
                  {isVisible ? "Zobrazeno" : "Skryto"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p
        aria-live="polite"
        className={cn(
          "mt-4 flex min-h-6 items-center gap-2 text-sm",
          feedback ? "font-bold" : "font-medium text-foreground-muted",
          feedback?.type === "success" && "text-success",
          feedback?.type === "error" && "text-danger",
        )}
      >
        {feedback?.type === "success" && <CheckCircle2 size={17} aria-hidden />}

        {feedback?.message ??
          "Skrytá karta se jen nezobrazuje, data zůstávají zachovaná."}
      </p>
    </section>
  );
}
