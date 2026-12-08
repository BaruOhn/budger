"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Lightbulb,
  PiggyBank,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";

import ContributionModal from "@/features/savings/components/ContributionModal";
import CreateSavingsGoalModal from "@/features/savings/components/CreateSavingsGoalModal";

import type { DailyTips } from "@/features/tips/daily-tip";

import { cn } from "@/lib/utils";

// Drobný odkaz v kartě: zdroj, místo v aplikaci a „Další tip“.
const META_LINK_CLASS =
  "inline-flex items-center gap-1 text-xs font-bold text-foreground-muted transition-colors hover:text-foreground";

/**
 * Tip k hospodaření jako samostatná karta Přehledu (NEW-1,
 * rozhodnutí 29): tip dne a tlačítko „Další tip“, které projde
 * seznam dokola. Obecný tip má odkaz na zdroj, tip na funkci odkaz
 * na místo v aplikaci.
 *
 * Nadpis má stejný styl jako ostatní karty (Bilance měsíce,
 * Rozpočet), ikona žárovky je v informační barvě.
 */
export function TipCard({
  tips,
  walletId,
}: {
  tips: DailyTips;
  walletId: string;
}) {
  const [index, setIndex] = useState(0);

  // Okno „Odložit do spoření“: vklad do cíle, nebo nový cíl (T3).
  const [savingsModal, setSavingsModal] = useState<"deposit" | "goal" | null>(
    null,
  );

  /*
   * Po vkladu se seznam obnoví (gratulace zmizí) a může být kratší –
   * index se proto bere dokola.
   */
  const tip = tips.items[index % Math.max(1, tips.items.length)];

  if (!tip) {
    return null;
  }

  const showNext = () => setIndex((index + 1) % tips.items.length);

  const saveAction = tip.action?.kind === "save" ? tip.action : null;

  const openSavings = () =>
    setSavingsModal(tips.savings?.goals.length ? "deposit" : "goal");

  return (
    <Card>
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-info-subtle text-info"
        >
          <Lightbulb size={20} />
        </span>

        <div className="min-w-0 flex-1">
          {/*
           * „Další tip“ v řádku nadpisu, ne v patičce – karta tak není
           * vyšší kvůli samotnému tlačítku.
           */}
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
              Tip
            </h2>

            {tips.items.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                className={cn(META_LINK_CLASS, "-my-1 shrink-0 py-1")}
              >
                Další tip
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Čtečka oznámí nový tip po kliknutí na „Další tip“. */}
          <div aria-live="polite">
            <p className="mt-1.5 font-bold leading-relaxed text-foreground">
              {tip.text}
            </p>

            {/*
             * Odkaz do aplikace a zdroj jako jeden drobný řádek (tip na
             * míru může mít obojí; když se nevejdou, zalomí se).
             */}
            {(tip.link || tip.source) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                {tip.link && (
                  <Link href={tip.link.href} className={META_LINK_CLASS}>
                    {tip.link.label}
                    <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                )}

                {tip.source && (
                  <a
                    href={tip.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={META_LINK_CLASS}
                  >
                    Zdroj: {tip.source.label}
                    <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only">(otevře se v novém okně)</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Gratulace za rozpočet: zbylé peníze rovnou do spoření (T3). */}
          {saveAction && tips.savings && (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={openSavings}
              className="mt-3 w-auto"
            >
              <PiggyBank size={16} aria-hidden="true" />
              Odložit do spoření
            </Button>
          )}
        </div>
      </div>

      {saveAction && tips.savings && (
        <>
          <ContributionModal
            isOpen={savingsModal === "deposit"}
            onClose={() => setSavingsModal(null)}
            walletId={walletId}
            goals={tips.savings.goals}
            movementType="deposit"
            initialAmount={saveAction.amount}
          />

          {/* Bez cíle nabídne založit Finanční rezervu s prvním vkladem. */}
          <CreateSavingsGoalModal
            isOpen={savingsModal === "goal"}
            onClose={() => setSavingsModal(null)}
            walletId={walletId}
            initialValues={{
              name: "Finanční rezerva",
              targetAmount: tips.savings.suggestedReserveTarget,
              depositAmount: saveAction.amount,
            }}
          />
        </>
      )}
    </Card>
  );
}
