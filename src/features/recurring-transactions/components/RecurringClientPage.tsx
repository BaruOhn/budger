"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Plus } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";
import TermHelp from "@/features/glossary/components/TermHelp";

import RecurringRow, { type RecurringRowAction } from "./RecurringRow";

import RecurringModal from "./RecurringModal";

import type { RecurringPageData, RecurringTransaction } from "../types";

import { useDialog } from "@/components/modals/DialogProvider";
import { useOpenFromUrl } from "@/components/ui/useOpenFromUrl";

import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";

import {
  deleteRecurringTransaction,
  pauseRecurringTransaction,
  resumeRecurringTransaction,
} from "../actions";

const ACTIONS = [
  {
    id: "add-recurring",

    label: "Nová pravidelná platba",

    icon: "plus" as const,
  },
];

const STATUS_GROUPS = [
  {
    status: "ACTIVE" as const,

    title: "Aktivní",
  },
  {
    status: "PAUSED" as const,

    title: "Pozastavené",
  },
];

const recurringActions = {
  pause: pauseRecurringTransaction,
  resume: resumeRecurringTransaction,
  delete: deleteRecurringTransaction,
} satisfies Record<RecurringRowAction, unknown>;

const actionErrorMessages: Record<RecurringRowAction, string> = {
  pause: "Pravidelnou platbu se nepodařilo pozastavit.",

  resume: "Pravidelnou platbu se nepodařilo obnovit.",

  delete: "Pravidelnou platbu se nepodařilo odstranit.",
};

interface ModalState {
  isOpen: boolean;

  item: RecurringTransaction | null;
}

interface PendingAction {
  itemId: string;
  action: RecurringRowAction;
}

function getActionConfirmation(
  item: RecurringTransaction,
  action: RecurringRowAction,
): ConfirmDialogOptions | null {
  switch (action) {
    case "pause":
      return null;

    case "resume":
      return {
        title: "Obnovit pravidelnou platbu?",
        description:
          `Platba „${item.label}“ bude znovu aktivní. ` +
          "Termíny, které nastaly během pozastavení, budou označeny jako přeskočené.",
        tone: "primary",
        confirmLabel: "Obnovit platbu",
        cancelLabel: "Ponechat pozastavenou",
      };

    /*
     * Odstraněním platba končí (rozhodnuto 30. 11. 2026); ukončené
     * platby se nikde nezobrazují, protože je nelze obnovit.
     */
    case "delete":
      return {
        title: "Odstranit pravidelnou platbu?",
        description:
          `Platba „${item.label}“ už nebude vytvářet další transakce. ` +
          "Transakce, které už vytvořila, zůstanou v historii.",
        tone: "danger",
        confirmLabel: "Odstranit platbu",
        cancelLabel: "Ponechat platbu",
      };
  }
}

export default function RecurringClientPage({
  data,
  walletId,
}: {
  data: RecurringPageData;
  walletId: string;
}) {
  const router = useRouter();

  const dialog = useDialog();

  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,

    item: null,
  });

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const hasItems = data.items.length > 0;

  const openAdd = () => {
    setModalState({
      isOpen: true,

      item: null,
    });
  };

  const openEdit = (item: RecurringTransaction) => {
    setModalState({
      isOpen: true,

      item,
    });
  };

  // Odkaz z karty novinek (?upravit=…) rovnou otevře úpravu plánu.
  useOpenFromUrl(data.items, openEdit);

  const closeModal = () => {
    setModalState({
      isOpen: false,

      item: null,
    });
  };

  // Vrací, zda se akce provedla – okno úpravy se pak zavře.
  const handleAction = async (
    item: RecurringTransaction,
    action: RecurringRowAction,
  ): Promise<boolean> => {
    /*
     * Zabrání několika souběžným změnám
     * vyvolaným opakovaným kliknutím.
     */
    if (pendingAction) {
      return false;
    }

    const confirmation = getActionConfirmation(item, action);

    if (confirmation && !(await dialog.confirm(confirmation))) {
      return false;
    }

    setPendingAction({
      itemId: item.id,

      action,
    });

    const result = await recurringActions[action](walletId, item.id);

    setPendingAction(null);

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

  // Akce z patičky okna úpravy; po provedení se okno zavře.
  const runModalAction = async (action: RecurringRowAction) => {
    if (modalState.item && (await handleAction(modalState.item, action))) {
      closeModal();
    }
  };

  return (
    <>
      {/* Záložka stránky Transakce (rozhodnutí 16) s akcí v hlavičce. */}
      <TransactionsPageHeader
        walletId={walletId}
        tabsHelp={<TermHelp term="recurringPayment" iconSize={18} />}
        actions={
          <PageActionButton icon={Plus} onClick={openAdd}>
            Nová pravidelná platba
          </PageActionButton>
        }
      />

      <div>
        {hasItems ? (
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
                  {/* Nadpis sekce jako v Kategoriích (rozhodnutí 19). */}
                  <SectionHeading
                    title={group.title}
                    className={`mb-0 min-h-15 py-4 ${PAGE_GUTTER_RIGHT}`}
                  />

                  <div
                    className="
                      overflow-hidden
                      rounded-bleed
                      bg-surface
                    "
                  >
                    <div className="divide-y divide-border">
                      {groupItems.map((item) => (
                        <RecurringRow
                          key={item.id}
                          item={{
                            ...item,
                            tone: item.type,
                            icon: item.categoryIcon,
                            color: item.categoryColor,
                          }}
                          editLabel={`Upravit platbu ${item.label}`}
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
            title="Zatím žádné pravidelné platby"
            description="Nájem, předplatné nebo výplatu zadáš jednou a Budger je pak bude zapisovat za tebe."
          />
        )}

        <FloatingActionButton
          actions={ACTIONS}
          onAction={(id) => {
            if (id === "add-recurring") {
              openAdd();
            }
          }}
        />

        {modalState.isOpen && (
          <RecurringModal
            key={modalState.item?.id ?? "new"}
            isOpen
            onClose={closeModal}
            item={modalState.item}
            walletId={walletId}
            categories={data.categories}
            tags={data.tags}
            onPause={() => runModalAction("pause")}
            onResume={() => runModalAction("resume")}
            onDelete={() => runModalAction("delete")}
            actionPending={pendingAction !== null}
          />
        )}
      </div>
    </>
  );
}
