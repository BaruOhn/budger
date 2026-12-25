"use client";

import { useRef, useState } from "react";

import {
  CalendarClock,
  ChartBarBig,
  ChartColumn,
  CheckCircle2,
  Lightbulb,
  ListChecks,
  PiggyBank,
  Scale,
  Target,
  type LucideIcon,
} from "lucide-react";

import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import Switch from "@/components/ui/Switch";
import { TEXT } from "@/components/ui/typography";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { cn } from "@/lib/utils";

import { updateHiddenDashboardCards } from "../actions";
import { DASHBOARD_CARDS, type DashboardCardId } from "../dashboard-cards";

// Rozpočet a Cíl spoření mají stejnou ikonu jako v menu.
const CARD_ICONS: Record<DashboardCardId, LucideIcon> = {
  "first-steps": ListChecks,
  trend: ChartColumn,
  "expense-categories": ChartBarBig,
  "month-summary": Scale,
  budget: Target,
  "savings-goal": PiggyBank,
  "upcoming-payments": CalendarClock,
  tip: Lightbulb,
};

interface Feedback {
  type: "success" | "error";
  message: string;
}

/**
 * Vykreslí výběr karet zobrazených na Přehledu. Přepnutí vypínače
 * uložíme hned, stejně jako připnutí nad ním.
 *
 * Vypínače během ukládání necháváme aktivní, rychlá kliknutí proto
 * řadíme do fronty. Každé uloží celý výběr platný v okamžiku kliknutí
 * a počká na předchozí, takže v databázi skončí vždy poslední stav.
 */
export default function DashboardCardsSettings({
  walletId,
  initialHiddenCards,
}: {
  walletId: string;
  initialHiddenCards: DashboardCardId[];
}) {
  const [hiddenCards, setHiddenCards] = useState(initialHiddenCards);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Poslední výběr, i ještě neuložený, a poslední uložený výběr.
  const latestRef = useRef(initialHiddenCards);
  const savedRef = useRef(initialHiddenCards);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const save = async (next: DashboardCardId[]) => {
    const result = await updateHiddenDashboardCards(walletId, next);

    if (!result.ok) {
      // Uložený stav vrátíme, jen když mezitím nepřišlo další kliknutí.
      if (latestRef.current === next) {
        latestRef.current = savedRef.current;
        setHiddenCards(savedRef.current);
      }

      setFeedback({ type: "error", message: result.error });

      return;
    }

    savedRef.current = next;
    setFeedback({
      type: "success",
      message: "Karty na Přehledu jsou uložené.",
    });
  };

  const toggleCard = (id: DashboardCardId) => {
    const current = latestRef.current;
    const next = current.includes(id)
      ? current.filter((hiddenId) => hiddenId !== id)
      : [...current, id];

    latestRef.current = next;
    setHiddenCards(next);

    // Výpadek spojení nesmí frontu zastavit, další kliknutí se uloží.
    queueRef.current = queueRef.current
      .then(() => save(next))
      .catch(() =>
        setFeedback({ type: "error", message: CONNECTION_ERROR_MESSAGE }),
      );
  };

  return (
    <section>
      <SectionHeading
        title="Karty na Přehledu"
        className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
      />

      <ul className="divide-y divide-border overflow-hidden rounded-bleed bg-surface">
        {DASHBOARD_CARDS.map((card) => {
          const isVisible = !hiddenCards.includes(card.id);
          const CardIcon = CARD_ICONS[card.id];

          // Vypínač nemá vlastní text, jméno a popis bere z textů v řádku.
          const nameId = `dashboard-card-${card.id}-name`;
          const descriptionId = `dashboard-card-${card.id}-description`;

          return (
            <li
              key={card.id}
              className={cn(
                "flex items-center justify-between gap-4",
                "px-4 py-4 md:px-6",
                "transition-colors",
                // Skrytou kartu ztlumíme jako archivovanou kategorii.
                isVisible ? "hover:bg-surface-hover" : "bg-surface-subtle",
              )}
            >
              <div className="flex min-w-0 items-center gap-4">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center",
                    "rounded-inner transition-colors",
                    isVisible
                      ? "bg-primary-subtle text-primary"
                      : "bg-surface-active text-foreground-muted",
                  )}
                >
                  <CardIcon size={20} />
                </span>

                <div className="min-w-0">
                  <p
                    id={nameId}
                    className={cn(
                      TEXT.item,
                      "wrap-break-word",
                      isVisible ? "text-foreground" : "text-foreground-muted",
                    )}
                  >
                    {card.name}
                  </p>

                  <p
                    id={descriptionId}
                    className={cn(TEXT.text, "mt-0.5 text-foreground-muted")}
                  >
                    {card.description}
                  </p>
                </div>
              </div>

              <Switch
                checked={isVisible}
                onChange={() => toggleCard(card.id)}
                ariaLabelledBy={nameId}
                ariaDescribedBy={descriptionId}
              />
            </li>
          );
        })}
      </ul>

      {/* Odstup má jen viditelná hláška, prázdná nenechá mezeru. */}
      <p
        aria-live="polite"
        className={cn(
          TEXT.strong,
          feedback && "mt-3 flex items-center gap-2 px-4 md:px-6",
          feedback?.type === "success" && "text-success",
          feedback?.type === "error" && "text-danger",
        )}
      >
        {feedback?.type === "success" && (
          <CheckCircle2 size={17} aria-hidden="true" />
        )}

        {feedback?.message}
      </p>
    </section>
  );
}
