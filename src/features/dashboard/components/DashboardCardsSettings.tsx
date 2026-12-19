"use client";

import { useRef, useState } from "react";

import {
  ChartBarBig,
  ChartColumn,
  ListChecks,
  CheckCircle2,
  CalendarClock,
  Lightbulb,
  PiggyBank,
  Scale,
  Target,
  type LucideIcon,
} from "lucide-react";

import SectionHeading from "@/components/ui/SectionHeading";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import Switch from "@/components/ui/Switch";

import { cn } from "@/lib/utils";

import { updateHiddenDashboardCards } from "../actions";

import { DASHBOARD_CARDS, type DashboardCardId } from "../dashboardCards";
import { TEXT } from "@/components/ui/typography";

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
 * Přepnutí vypínače se uloží hned, stejně jako připnutí nad ním
 * (rozhodnuto 4. 12. 2026, N2 – dřív se ukládalo tlačítkem).
 *
 * Vypínače se během ukládání nevypínají (dřív všechny na chvíli
 * zprůhledněly). Rychlé kliknutí za sebou proto ukládání řadí do fronty:
 * každé uloží celý výběr platný v okamžiku kliknutí a čeká na předchozí,
 * takže v databázi skončí vždy poslední stav. Hláška pod seznamem se
 * mezi kliknutími nemaže, mění se až s dalším výsledkem.
 */
export default function DashboardCardsSettings({
  walletId,
  initialHiddenCards,
}: DashboardCardsSettingsProps) {
  const [hiddenCards, setHiddenCards] = useState(initialHiddenCards);

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Poslední výběr (i ještě neuložený) a poslední uložený výběr.
  const latestRef = useRef(initialHiddenCards);

  const savedRef = useRef(initialHiddenCards);

  // Fronta ukládání – další uložení začne až po dokončení předchozího.
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const save = async (next: DashboardCardId[]) => {
    const result = await updateHiddenDashboardCards(walletId, next);

    if (!result.ok) {
      // Vrátí se uložený stav, pokud mezitím nepřišlo další kliknutí.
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
      message: "Karty na Přehledu byly uloženy.",
    });
  };

  const toggleCard = (id: DashboardCardId) => {
    const current = latestRef.current;

    const next = current.includes(id)
      ? current.filter((hiddenId) => hiddenId !== id)
      : [...current, id];

    // Přepne se hned, uloží se na pozadí.
    latestRef.current = next;
    setHiddenCards(next);

    // Výpadek spojení nesmí frontu zastavit – další kliknutí se uloží.
    queueRef.current = queueRef.current
      .then(() => save(next))
      .catch(() =>
        setFeedback({
          type: "error",
          message: "Karty se nepodařilo uložit. Zkus to znovu.",
        }),
      );
  };

  return (
    <section>
      {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
      <SectionHeading
        title="Karty na Přehledu"
        className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
      />

      <ul className="divide-y divide-border overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface">
        {DASHBOARD_CARDS.map((card) => {
          const isVisible = !hiddenCards.includes(card.id);

          const CardIcon = CARD_ICONS[card.id];

          // Jméno a popis vypínače z textů v řádku.
          const nameId = `dashboard-card-${card.id}-name`;

          const descriptionId = `dashboard-card-${card.id}-description`;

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
                    id={nameId}
                    className={cn(
                      TEXT.item,
                      "break-words",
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

              {/*
               * Vypínač jako v okně rozpočtu (MOD1e): zapnuto = karta je
               * na Přehledu. Čtečka slyší název karty a „zapnuto / vypnuto“.
               */}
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
