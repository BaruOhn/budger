"use client";

import { Plus } from "lucide-react";

import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import TermHelp from "@/features/glossary/components/TermHelp";
import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";

import type {
  RecurringPageData,
  RecurringPlanAction,
  RecurringTransaction,
} from "../types";
import { useRecurringPlans } from "../use-recurring-plans";
import RecurringModal from "./RecurringModal";
import RecurringPlanGroups from "./RecurringPlanGroups";
import RecurringRow from "./RecurringRow";

const ERROR_TITLES: Record<RecurringPlanAction, string> = {
  pause: "Pravidelnou platbu se nepodařilo pozastavit.",
  resume: "Pravidelnou platbu se nepodařilo obnovit.",
  delete: "Pravidelnou platbu se nepodařilo smazat.",
};

function getActionConfirmation(
  item: RecurringTransaction,
  action: RecurringPlanAction,
): ConfirmDialogOptions | null {
  switch (action) {
    case "pause":
      return null;

    case "resume":
      return {
        title: "Obnovit pravidelnou platbu?",
        description:
          `Platba „${item.label}“ bude znovu aktivní. ` +
          "Platby z doby pozastavení se zpětně nedoplní.",
        tone: "primary",
        confirmLabel: "Obnovit platbu",
        cancelLabel: "Ponechat pozastavenou",
      };

    // Smazanou platbu nejde obnovit, ukončené platby proto nikde neukazujeme.
    case "delete":
      return {
        title: "Smazat pravidelnou platbu?",
        description:
          `Budger už platbu „${item.label}“ nebude automaticky vytvářet. ` +
          "Dosud vytvořené transakce zůstanou v historii.",
        tone: "danger",
        confirmLabel: "Smazat platbu",
        cancelLabel: "Ponechat platbu",
      };
  }
}

/**
 * Vykreslí záložku Pravidelné platby stránky Transakce: plány rozdělené
 * na aktivní a pozastavené, klik na řádek otevře úpravu.
 */
export default function RecurringClientPage({
  data,
  walletId,
}: {
  data: RecurringPageData;
  walletId: string;
}) {
  const plans = useRecurringPlans({
    walletId,
    items: data.items,
    getConfirmation: getActionConfirmation,
    errorTitles: ERROR_TITLES,
  });

  return (
    <>
      <TransactionsPageHeader
        walletId={walletId}
        tabsHelp={<TermHelp term="recurringPayment" iconSize={18} />}
        actions={
          <PageActionButton icon={Plus} onClick={plans.openAdd}>
            Nová pravidelná platba
          </PageActionButton>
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
                  tone: item.type,
                  icon: item.categoryIcon,
                  color: item.categoryColor,
                }}
                editLabel={`Upravit platbu ${item.label}`}
                onEdit={() => plans.openEdit(item)}
              />
            )}
          />
        ) : (
          <BudgerEmptyState
            title="Zatím žádné pravidelné platby"
            description="Nájem, předplatné nebo výplatu zadáš jednou a Budger je pak bude zapisovat za tebe."
          />
        )}

        <FloatingActionButton
          actions={[
            {
              id: "add-recurring",
              label: "Nová pravidelná platba",
              icon: "plus",
            },
          ]}
          onAction={plans.openAdd}
        />

        {plans.isModalOpen && (
          <RecurringModal
            key={plans.modalProps.item?.id ?? "new"}
            {...plans.modalProps}
            walletId={walletId}
            categories={data.categories}
            tags={data.tags}
          />
        )}
      </div>
    </>
  );
}
