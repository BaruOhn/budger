"use client";

import { useState } from "react";

import { Plus, Target } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { formatCurrency } from "@/lib/formatters";
import { roundMoneyAmount } from "@/lib/amount";
import { cn } from "@/lib/utils";

import type { SavingsGoalListEntry } from "../types";

import ContributionModal from "./ContributionModal";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import SavingsGoalListItem from "./SavingsGoalListItem";
import SavingsPageHeader from "./SavingsPageHeader";
import { TEXT } from "@/components/ui/typography";

/**
 * Stránka Spoření: dlaždice všech cílů (rozhodnutí 23, místo přepínání
 * jednoho cíle šipkami; dlaždice s kruhem odlišují cíle od rozpočtů).
 * Vklad jde přidat rovnou odsud (cíl se vybere v okně); výběry, úpravy
 * pohybů a graf jsou v detailu cíle.
 */
export default function SavingsClientPage({
  goals,
  savedThisMonth,
  walletId,
}: {
  goals: SavingsGoalListEntry[];

  // Vklady − výběry v aktuálním měsíci (SAV-8).
  savedThisMonth: number;
  walletId: string;
}) {
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

  const goalList = goals.map((entry) => entry.goal);

  const hasGoals = goals.length > 0;

  const totalSaved = roundMoneyAmount(
    goals.reduce((sum, entry) => sum + entry.goal.currentAmount, 0),
  );

  /*
   * Z dlaždice se otevírá detail (rozhodnutí 27); úprava, smazání
   * a připnutí jsou v detailu. Okno zde jen vytváří nový cíl.
   */
  const openCreate = () => setIsGoalModalOpen(true);

  const closeGoalModal = () => setIsGoalModalOpen(false);

  return (
    <>
      {/* Záložka Cíle stránky Spoření (SAV-6) s akcemi v hlavičce. */}
      <SavingsPageHeader
        walletId={walletId}
        goalNames={goalList.map((goal) => goal.name)}
        actions={
          <>
            <PageActionButton
              icon={Target}
              variant={hasGoals ? "secondary" : "primary"}
              onClick={openCreate}
            >
              Nový cíl
            </PageActionButton>

            {/* Vklad má smysl až s nějakým cílem. */}
            {hasGoals && (
              <PageActionButton
                icon={Plus}
                onClick={() => setIsDepositModalOpen(true)}
              >
                Přidat vklad
              </PageActionButton>
            )}
          </>
        }
      >
        {/*
         * Souhrn bez počtu cílů – „ve 2 cílech“ / „v 5 cílech“ by se
         * skloňovalo. Písmo jako ostatní popisky (15. 12. 2026, dřív
         * 16 px tučně), částky zůstávají zvýrazněné.
         */}
        {goals.length > 0 && (
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            Ve všech cílech je naspořeno{" "}
            <strong className="font-black text-foreground">
              {formatCurrency(totalSaved)}
            </strong>
            .
            {/*
             * Odložené v tomto měsíci (SAV-8) – patří ke spoření, ne do
             * rozpočtů ani výdajů (rozhodnutí 2). Bez pohybů v měsíci
             * se nic nepřidá.
             */}
            {savedThisMonth > 0 && (
              <>
                {" "}
                Tento měsíc přibylo{" "}
                <strong className="font-black text-success">
                  {formatCurrency(savedThisMonth)}
                </strong>
                .
              </>
            )}
            {savedThisMonth < 0 && (
              <>
                {" "}
                Tento měsíc bylo vybráno{" "}
                <strong className="font-black text-foreground">
                  {formatCurrency(-savedThisMonth)}
                </strong>
                .
              </>
            )}
          </p>
        )}
      </SavingsPageHeader>

      {goals.length > 0 ? (
        <div
          className={cn(
            "grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4",
            // Mřížka karet má okraj vpravo jako dlaždice Přehledu. Sloupců je,
            // kolik se jich vejde při minimální šířce dlaždice (FE-1) – podle
            // místa pro obsah, ne podle šířky okna.
            PAGE_GUTTER_RIGHT,
          )}
        >
          {goals.map((entry) => (
            <SavingsGoalListItem
              key={entry.goal.id}
              entry={entry}
              walletId={walletId}
            />
          ))}
        </div>
      ) : (
        <div className="w-full">
          <BudgerEmptyState
            title="Zatím nespoříš"
            description="Vytvoř si svůj první spořicí cíl a začni šetřit, na co chceš."
          />
        </div>
      )}

      <FloatingActionButton
        actions={[
          ...(hasGoals
            ? [{ id: "deposit", label: "Přidat vklad", icon: "plus" } as const]
            : []),
          {
            id: "create-saving-goal",
            label: "Nový cíl spoření",
            icon: "target",
          },
        ]}
        onAction={(id) =>
          id === "deposit" ? setIsDepositModalOpen(true) : openCreate()
        }
      />

      <CreateSavingsGoalModal
        isOpen={isGoalModalOpen}
        onClose={closeGoalModal}
        walletId={walletId}
        goalToEdit={null}
      />

      <ContributionModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        walletId={walletId}
        goals={goalList}
        movementType="deposit"
      />
    </>
  );
}
