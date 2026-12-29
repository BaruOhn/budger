"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Lightbulb, PiggyBank } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import IconTile from "@/components/ui/IconTile";
import { TEXT } from "@/components/ui/typography";
import SavingsGoalModal from "@/features/savings/components/SavingsGoalModal";
import SavingsMovementModal from "@/features/savings/components/SavingsMovementModal";
import { RESERVE_GOAL_NAME } from "@/features/savings/constants";
import type { DailyTips } from "@/features/tips/daily-tip";
import { cn } from "@/lib/utils";

import { DASHBOARD_SMALL_LINK_CLASS } from "./card-link";

/**
 * Vykreslí kartu Tip: tip dne a tlačítko „Další tip“, které projde seznam
 * dokola. Tip na funkci má odkaz na místo v aplikaci, u gratulace
 * k rozpočtu nabídne odložit zbylé peníze do spoření.
 *
 * Zdroje obecných tipů u tipu neopakujeme, jsou souhrnně v okně
 * „O aplikaci“.
 */
export default function TipCard({
  tips,
  walletId,
}: {
  tips: DailyTips;
  walletId: string;
}) {
  const [index, setIndex] = useState(0);
  const [savingsModal, setSavingsModal] = useState<"deposit" | "goal" | null>(
    null,
  );

  // Po vkladu se seznam obnoví a gratulace z něj zmizí, index proto bereme dokola.
  const tip = tips.items[index % Math.max(1, tips.items.length)];

  if (!tip) {
    return null;
  }

  const saveAction = tip.action?.kind === "save" ? tip.action : null;
  const showNext = () => setIndex((index + 1) % tips.items.length);

  // Bez cíle místo vkladu nabídneme rovnou založit Finanční rezervu.
  const openSavings = () =>
    setSavingsModal(tips.savings?.goals.length ? "deposit" : "goal");

  return (
    <Card tone="attention">
      <div className="flex items-start gap-4">
        <IconTile
          icon={Lightbulb}
          className="bg-attention-strong/15 text-attention-strong"
        />

        <div className="min-w-0 flex-1">
          {/* „Další tip“ dáme do řádku nadpisu, aby kvůli němu karta nebyla vyšší. */}
          <div className="flex items-center justify-between gap-4">
            <h2 className={TEXT.label}>Tip</h2>

            {tips.items.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                className={cn(DASHBOARD_SMALL_LINK_CLASS, "-my-1 py-1")}
              >
                Další tip
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Čtečka oznámí nový tip po kliknutí na „Další tip“. */}
          <div aria-live="polite">
            <p className={cn(TEXT.text, "mt-2 leading-relaxed")}>{tip.text}</p>

            {tip.link && (
              <Link
                href={tip.link.href}
                className={cn(DASHBOARD_SMALL_LINK_CLASS, "mt-2")}
              >
                {tip.link.label}
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            )}
          </div>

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
          {savingsModal === "deposit" && (
            <SavingsMovementModal
              onClose={() => setSavingsModal(null)}
              walletId={walletId}
              goals={tips.savings.goals}
              movementType="deposit"
              initialAmount={saveAction.amount}
            />
          )}

          {savingsModal === "goal" && (
            <SavingsGoalModal
              onClose={() => setSavingsModal(null)}
              walletId={walletId}
              initialValues={{
                name: RESERVE_GOAL_NAME,
                targetAmount: tips.savings.suggestedReserveTarget,
                depositAmount: saveAction.amount,
              }}
            />
          )}
        </>
      )}
    </Card>
  );
}
