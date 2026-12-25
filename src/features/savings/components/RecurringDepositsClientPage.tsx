"use client";

import { Plus } from "lucide-react";

import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import TermHelp from "@/features/glossary/components/TermHelp";
import RecurringPlanGroups from "@/features/recurring-transactions/components/RecurringPlanGroups";
import RecurringRow from "@/features/recurring-transactions/components/RecurringRow";
import type {
  RecurringDeposit,
  RecurringDepositsPageData,
  RecurringPlanAction,
} from "@/features/recurring-transactions/types";
import { useRecurringPlans } from "@/features/recurring-transactions/use-recurring-plans";

import RecurringDepositModal from "./RecurringDepositModal";
import SavingsPageHeader from "./SavingsPageHeader";

const ERROR_TITLES: Record<RecurringPlanAction, string> = {
  pause: "Pravidelný vklad se nepodařilo pozastavit.",
  resume: "Pravidelný vklad se nepodařilo obnovit.",
  delete: "Pravidelný vklad se nepodařilo smazat.",
};

function getActionConfirmation(
  item: RecurringDeposit,
  action: RecurringPlanAction,
): ConfirmDialogOptions | null {
  switch (action) {
    case "pause":
      return null;

    case "resume":
      return {
        title: "Obnovit pravidelný vklad?",
        description:
          `Vklad do cíle „${item.goalName}“ bude znovu aktivní. ` +
          "Vklady z doby pozastavení se zpětně nedoplní.",
        tone: "primary",
        confirmLabel: "Obnovit vklad",
        cancelLabel: "Ponechat pozastavený",
      };

    case "delete":
      return {
        title: "Smazat pravidelný vklad?",
        description:
          `Budger už vklady do cíle „${item.goalName}“ nebude automaticky vytvářet. ` +
          "Dosud vytvořené vklady zůstanou v cíli i v historii.",
        tone: "danger",
        confirmLabel: "Smazat vklad",
        cancelLabel: "Ponechat vklad",
      };
  }
}

/**
 * Vykreslí záložku Pravidelné vklady stránky Spoření se stejným
 * uspořádáním jako Pravidelné platby v Transakcích.
 */
export default function RecurringDepositsClientPage({
  data,
  walletId,
}: {
  data: RecurringDepositsPageData;
  walletId: string;
}) {
  const plans = useRecurringPlans({
    walletId,
    items: data.items,
    getConfirmation: getActionConfirmation,
    errorTitles: ERROR_TITLES,
  });
  // Vklad potřebuje cíl, jeden cíl ale může mít vkladů víc.
  const hasGoals = data.goals.length > 0;

  return (
    <>
      <SavingsPageHeader
        walletId={walletId}
        tabsHelp={<TermHelp term="recurringDeposit" iconSize={18} />}
        goalNames={data.goals.map((goal) => goal.name)}
        actions={
          hasGoals && (
            <PageActionButton icon={Plus} onClick={plans.openAdd}>
              Nový pravidelný vklad
            </PageActionButton>
          )
        }
      />

      <div>
        {data.items.length > 0 ? (
          <RecurringPlanGroups
            items={data.items}
            renderRow={(item) => (
              <RecurringRow
                item={{
                  ...item,
                  label: item.goalName,
                  tone: "deposit",
                  icon: item.goalIcon,
                  color: item.goalColor,
                }}
                editLabel={`Upravit pravidelný vklad do cíle ${item.goalName}`}
                onEdit={() => plans.openEdit(item)}
              />
            )}
          />
        ) : (
          <BudgerEmptyState
            title="Zatím žádné pravidelné vklady"
            description={
              hasGoals
                ? "Funguje jako trvalý příkaz na spořicí účet: zadáš ho jednou a Budger pak každý vklad zapíše za tebe."
                : "Nejdřív si v záložce Cíle vytvoř cíl spoření."
            }
          />
        )}

        {hasGoals && (
          <FloatingActionButton
            actions={[
              {
                id: "add-recurring-deposit",
                label: "Nový pravidelný vklad",
                icon: "plus",
              },
            ]}
            onAction={plans.openAdd}
          />
        )}

        {plans.isModalOpen && (
          <RecurringDepositModal
            key={plans.modalProps.item?.id ?? "new"}
            {...plans.modalProps}
            walletId={walletId}
            goals={data.goals}
          />
        )}
      </div>
    </>
  );
}
