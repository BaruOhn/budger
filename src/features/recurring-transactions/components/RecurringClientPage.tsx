"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Plus } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";

import RecurringRow, { type RecurringRowAction } from "./RecurringRow";

import RecurringModal from "./RecurringModal";

import type { RecurringPageData, RecurringTransaction } from "../types";

import { useDialog } from "@/components/modals/DialogProvider";

import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";

import {
  deleteRecurringTransaction,
  endRecurringTransaction,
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

    title: "Aktivní trvalé příkazy a vklady",
  },
  {
    status: "PAUSED" as const,

    title: "Pozastavené pravidelné platby",
  },
];

const recurringActions = {
  pause: pauseRecurringTransaction,
  resume: resumeRecurringTransaction,
  end: endRecurringTransaction,
  delete: deleteRecurringTransaction,
} satisfies Record<RecurringRowAction, unknown>;

const actionErrorMessages: Record<RecurringRowAction, string> = {
  pause: "Pravidelnou platbu se nepodařilo pozastavit.",

  resume: "Pravidelnou platbu se nepodařilo obnovit.",

  end: "Pravidelnou platbu se nepodařilo ukončit.",

  delete: "Pravidelnou platbu se nepodařilo smazat.",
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

    case "end":
      return {
        title: "Ukončit pravidelnou platbu?",
        description:
          `Platba „${item.label}“ už nebude vytvářet další transakce. ` +
          "Dosavadní historie zůstane zachována.",
        tone: "warning",
        confirmLabel: "Ukončit platbu",
        cancelLabel: "Ponechat aktivní",
      };

    case "delete":
      return {
        title: "Trvale smazat pravidelnou platbu?",
        description:
          item.status === "ENDED"
            ? `Platba „${item.label}“ bude odstraněna z archivu. ` +
              "Transakce, které vytvořila, zůstanou v historii."
            : `Platba „${item.label}“ bude trvale odstraněna. ` +
              "Tuto akci nelze vrátit zpět.",
        tone: "danger",
        confirmLabel: "Trvale smazat",
        cancelLabel: "Ponechat platbu",
      };
  }
}

function noop(): void {
  // Ukončené řádky lze pouze smazat, ostatní akce nemají.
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

  const [showEnded, setShowEnded] = useState(false);

  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,

    item: null,
  });

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const currentItems = data.items.filter((item) => item.status !== "ENDED");

  const endedItems = data.items.filter((item) => item.status === "ENDED");

  const hasCurrentItems = currentItems.length > 0;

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

  const closeModal = () => {
    setModalState({
      isOpen: false,

      item: null,
    });
  };

  const handleAction = async (
    item: RecurringTransaction,
    action: RecurringRowAction,
  ) => {
    /*
     * Zabrání několika souběžným změnám
     * vyvolaným opakovaným kliknutím.
     */
    if (pendingAction) {
      return;
    }

    const confirmation = getActionConfirmation(item, action);

    if (confirmation && !(await dialog.confirm(confirmation))) {
      return;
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

      return;
    }

    router.refresh();
  };

  return (
    <>
      {/* Záložka stránky Transakce (rozhodnutí 16) s akcí v hlavičce. */}
      <TransactionsPageHeader
        walletId={walletId}
        actions={
          <PageActionButton icon={Plus} onClick={openAdd}>
            Nová pravidelná platba
          </PageActionButton>
        }
      />

      <div className="pb-24">
        {hasCurrentItems ? (
          <div className="space-y-8">
            {STATUS_GROUPS.map((group) => {
              const groupItems = currentItems.filter(
                (item) => item.status === group.status,
              );

              if (groupItems.length === 0) {
                return null;
              }

              return (
                <section key={group.status}>
                  <div className="px-4 py-3 md:px-6">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
                      {group.title}
                    </p>
                  </div>

                  <div
                    className="
                      overflow-hidden
                      rounded-l-3xl
                      bg-surface
                    "
                  >
                    <div className="divide-y divide-border">
                      {groupItems.map((item) => (
                        <RecurringRow
                          key={item.id}
                          item={item}
                          pendingAction={
                            pendingAction?.itemId === item.id
                              ? pendingAction.action
                              : null
                          }
                          onEdit={() => openEdit(item)}
                          onPause={() => handleAction(item, "pause")}
                          onResume={() => handleAction(item, "resume")}
                          onEnd={() => handleAction(item, "end")}
                          onDelete={() => handleAction(item, "delete")}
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
            title="Žádné aktivní pravidelné platby"
            description="Přidejte ho tlačítkem Nová pravidelná platba. Ukončené plány zůstávají dostupné v archivu."
          />
        )}

        {endedItems.length > 0 && (
          <section className="mt-8">
            <button
              type="button"
              onClick={() => setShowEnded((current) => !current)}
              className="
              px-4 py-3
              text-sm font-black
              text-foreground-muted
              transition-colors
              hover:text-foreground
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-focus-ring
              md:px-6
            "
              aria-expanded={showEnded}
            >
              {showEnded
                ? "Skrýt ukončené platby"
                : `Zobrazit ukončené platby (${endedItems.length})`}
            </button>

            {showEnded && (
              <div
                className="
                overflow-hidden
                rounded-l-3xl
                bg-surface
              "
              >
                <div className="divide-y divide-border">
                  {endedItems.map((item) => (
                    <RecurringRow
                      key={item.id}
                      item={item}
                      pendingAction={
                        pendingAction?.itemId === item.id
                          ? pendingAction.action
                          : null
                      }
                      onEdit={noop}
                      onPause={noop}
                      onResume={noop}
                      onEnd={noop}
                      onDelete={() => handleAction(item, "delete")}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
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
          />
        )}
      </div>
    </>
  );
}
