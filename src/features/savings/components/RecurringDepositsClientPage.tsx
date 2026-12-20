"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import { useOpenFromUrl } from "@/components/ui/useOpenFromUrl";
import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  deleteRecurringTransaction,
  pauseRecurringTransaction,
  resumeRecurringTransaction,
} from "@/features/recurring-transactions/actions";
import RecurringRow, {
  type RecurringRowAction,
} from "@/features/recurring-transactions/components/RecurringRow";
import type {
  RecurringDeposit,
  RecurringDepositsPageData,
} from "@/features/recurring-transactions/types";

import RecurringDepositModal from "./RecurringDepositModal";
import SavingsPageHeader from "./SavingsPageHeader";
import TermHelp from "@/features/glossary/components/TermHelp";

const STATUS_GROUPS = [
  { status: "ACTIVE" as const, title: "Aktivní" },
  { status: "PAUSED" as const, title: "Pozastavené" },
];

// Pozastavení, obnovení a odstranění jsou stejné jako u pravidelné platby.
const recurringActions = {
  pause: pauseRecurringTransaction,
  resume: resumeRecurringTransaction,
  delete: deleteRecurringTransaction,
} satisfies Record<RecurringRowAction, unknown>;

const actionErrorMessages: Record<RecurringRowAction, string> = {
  pause: "Pravidelný vklad se nepodařilo pozastavit.",
  resume: "Pravidelný vklad se nepodařilo obnovit.",
  delete: "Pravidelný vklad se nepodařilo odstranit.",
};

function getActionConfirmation(
  item: RecurringDeposit,
  action: RecurringRowAction,
): ConfirmDialogOptions | null {
  switch (action) {
    case "pause":
      return null;

    case "resume":
      return {
        title: "Obnovit pravidelný vklad?",
        description:
          `Vklad do cíle „${item.goalName}“ bude znovu aktivní. ` +
          "Termíny, které nastaly během pozastavení, se přeskočí.",
        tone: "primary",
        confirmLabel: "Obnovit vklad",
        cancelLabel: "Ponechat pozastavený",
      };

    case "delete":
      return {
        title: "Odstranit pravidelný vklad?",
        description:
          `Do cíle „${item.goalName}“ už se nebudou vytvářet další vklady. ` +
          "Vklady, které už vznikly, zůstanou v cíli i v historii.",
        tone: "danger",
        confirmLabel: "Odstranit vklad",
        cancelLabel: "Ponechat vklad",
      };
  }
}

/**
 * Záložka Pravidelné vklady stránky Spoření (SAV-6): stejné uspořádání
 * jako Pravidelné platby v Transakcích – skupiny Aktivní a Pozastavené,
 * klik na řádek otevře úpravu, nový vklad tlačítkem v hlavičce.
 */
export default function RecurringDepositsClientPage({
  data,
  walletId,
}: {
  data: RecurringDepositsPageData;
  walletId: string;
}) {
  const router = useRouter();

  const dialog = useDialog();

  const [modalItem, setModalItem] = useState<RecurringDeposit | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [pendingAction, setPendingAction] = useState(false);

  // Nový vklad jde nastavit, jakmile existuje cíl (cíl jich může mít víc).
  const hasGoals = data.goals.length > 0;

  const openAdd = () => {
    setModalItem(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: RecurringDeposit) => {
    setModalItem(item);
    setIsModalOpen(true);
  };

  // Odkaz z karty novinek (?upravit=…) rovnou otevře úpravu vkladu.
  useOpenFromUrl(data.items, openEdit);

  const closeModal = () => {
    setIsModalOpen(false);
    setModalItem(null);
  };

  // Vrací, zda se akce provedla – okno úpravy se pak zavře.
  const handleAction = async (
    item: RecurringDeposit,
    action: RecurringRowAction,
  ): Promise<boolean> => {
    if (pendingAction) {
      return false;
    }

    const confirmation = getActionConfirmation(item, action);

    if (confirmation && !(await dialog.confirm(confirmation))) {
      return false;
    }

    setPendingAction(true);

    const result = await recurringActions[action](walletId, item.id);

    setPendingAction(false);

    if (!result.ok) {
      await dialog.alert({
        title: actionErrorMessages[action],
        description: result.error,
        tone: "danger",
        confirmLabel: "Zavřít",
      });

      return false;
    }

    router.refresh();

    return true;
  };

  const runModalAction = async (action: RecurringRowAction) => {
    if (modalItem && (await handleAction(modalItem, action))) {
      closeModal();
    }
  };

  return (
    <>
      <SavingsPageHeader
        walletId={walletId}
        tabsHelp={<TermHelp term="recurringDeposit" iconSize={18} />}
        goalNames={data.goals.map((goal) => goal.name)}
        actions={
          hasGoals && (
            <PageActionButton icon={Plus} onClick={openAdd}>
              Nový pravidelný vklad
            </PageActionButton>
          )
        }
      />

      <div>
        {data.items.length > 0 ? (
          <div className="space-y-8">
            {STATUS_GROUPS.map((group) => {
              const groupItems = data.items.filter(
                (item) => item.status === group.status,
              );

              if (groupItems.length === 0) {
                return null;
              }

              return (
                <section key={group.status}>
                  <SectionHeading
                    title={group.title}
                    className={`mb-0 min-h-15 py-4 ${PAGE_GUTTER_RIGHT}`}
                  />

                  <div className="overflow-hidden rounded-bleed bg-surface">
                    <div className="divide-y divide-border">
                      {groupItems.map((item) => (
                        <RecurringRow
                          key={item.id}
                          item={{
                            label: item.goalName,
                            amount: item.amount,
                            tone: "deposit",
                            frequency: item.frequency,
                            status: item.status,
                            nextDate: item.nextDate,
                            endsAt: item.endsAt,
                            icon: item.goalIcon,
                            color: item.goalColor,
                            author: item.author,
                          }}
                          editLabel={`Upravit pravidelný vklad do cíle ${item.goalName}`}
                          onEdit={() => openEdit(item)}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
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
            onAction={(id) => {
              if (id === "add-recurring-deposit") {
                openAdd();
              }
            }}
          />
        )}

        {isModalOpen && (
          <RecurringDepositModal
            key={modalItem?.id ?? "new"}
            isOpen
            onClose={closeModal}
            item={modalItem}
            walletId={walletId}
            goals={data.goals}
            onPause={() => runModalAction("pause")}
            onResume={() => runModalAction("resume")}
            onDelete={() => runModalAction("delete")}
            actionPending={pendingAction}
          />
        )}
      </div>
    </>
  );
}
