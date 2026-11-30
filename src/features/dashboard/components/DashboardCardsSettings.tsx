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

import { Button } from "@/components/ui/Button";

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
 * Kliknutí na oko jen přepne stav ve formuláři, všechny změny
 * se uloží najednou tlačítkem Uložit.
 */
export default function DashboardCardsSettings({
  walletId,
  initialHiddenCards,
}: DashboardCardsSettingsProps) {
  // Naposledy uložený stav; podle něj se pozná, zda jsou neuložené změny.
  const [savedHiddenCards, setSavedHiddenCards] = useState(initialHiddenCards);

  const [hiddenCards, setHiddenCards] = useState(initialHiddenCards);

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [isPending, startTransition] = useTransition();

  const isDirty =
    hiddenCards.length !== savedHiddenCards.length ||
    hiddenCards.some((id) => !savedHiddenCards.includes(id));

  const toggleCard = (id: DashboardCardId) => {
    setHiddenCards((current) =>
      current.includes(id)
        ? current.filter((hiddenId) => hiddenId !== id)
        : [...current, id],
    );

    setFeedback(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    startTransition(async () => {
      const result = await updateHiddenDashboardCards(walletId, hiddenCards);

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });

        return;
      }

      setSavedHiddenCards(hiddenCards);

      setFeedback({
        type: "success",
        message: "Karty na Přehledu byly uloženy.",
      });
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <section>
        {/* Popisek sekce stejně jako na stránkách Kategorie a Štítky. */}
        <div className="flex min-h-15 items-center px-4 py-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
            Karty na Přehledu
          </h2>
        </div>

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
                 * zapnutá (zobrazená), stejně jako u přepínače.
                 */}
                <button
                  type="button"
                  aria-pressed={isVisible}
                  aria-label={`Zobrazit na Přehledu: ${card.name}`}
                  onClick={() => toggleCard(card.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-2",
                    "rounded-full px-3 py-2",
                    "text-sm font-black",
                    "transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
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
      </section>

      <div className="mt-6 flex flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between md:pr-6">
        <p
          aria-live="polite"
          className={cn(
            "flex min-h-6 items-center gap-2 text-sm",
            feedback ? "font-bold" : "font-medium text-foreground-muted",
            feedback?.type === "success" && "text-success",
            feedback?.type === "error" && "text-danger",
          )}
        >
          {feedback?.type === "success" && (
            <CheckCircle2 size={17} aria-hidden />
          )}

          {feedback?.message ??
            "Skrytá karta se jen nezobrazuje, data zůstávají zachovaná."}
        </p>

        <Button
          variant="primary"
          type="submit"
          disabled={isPending || !isDirty}
          className="w-full shrink-0 sm:w-auto"
        >
          {isPending ? "Ukládám..." : "Uložit změny"}
        </Button>
      </div>
    </form>
  );
}
