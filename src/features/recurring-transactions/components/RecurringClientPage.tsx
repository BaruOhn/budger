"use client";

import {
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import RecurringRow, {
  type RecurringRowAction,
} from "./RecurringRow";

import RecurringModal from "./RecurringModal";

import RescheduleRecurringModal from "./RescheduleRecurringModal";

import type {
  RecurringPageData,
  RecurringTransaction,
} from "../types";

import {
  deleteRecurringTransaction,
  endRecurringTransaction,
  pauseRecurringTransaction,
  resumeRecurringTransaction,
} from "../actions";

const ACTIONS = [
  {
    id:
      "add-recurring",

    label:
      "Nová pravidelná platba",

    icon:
      "plus" as const,
  },
];

const STATUS_GROUPS = [
  {
    status:
      "ACTIVE" as const,

    title:
      "Aktivní trvalé příkazy a vklady",
  },
  {
    status:
      "PAUSED" as const,

    title:
      "Pozastavené pravidelné platby",
  },
];

const actionErrorMessages:
  Record<
    RecurringRowAction,
    string
  > = {
    pause:
      "Pravidelnou platbu se nepodařilo pozastavit.",

    resume:
      "Pravidelnou platbu se nepodařilo obnovit.",

    end:
      "Pravidelnou platbu se nepodařilo ukončit.",

    delete:
      "Pravidelnou platbu se nepodařilo smazat.",
  };

interface ModalState {
  isOpen: boolean;

  item:
    | RecurringTransaction
    | null;
}

interface PendingAction {
  itemId: string;
  action: RecurringRowAction;
}

function getConfirmationMessage(
  item: RecurringTransaction,
  action: RecurringRowAction,
):
  | string
  | null {
  switch (action) {
    case "pause":
      return null;

    case "resume":
      return (
        `Obnovit platbu „${item.label}“? ` +
        "Termíny, které nastaly během pozastavení, budou označeny jako přeskočené."
      );

    case "end":
      return (
        `Opravdu chcete ukončit platbu „${item.label}“? ` +
        "Dosavadní historie zůstane zachována."
      );

    case "delete":
      return (
        `Opravdu chcete platbu „${item.label}“ smazat?`
      );
  }
}

function noop(): void {
  // Ukončené řádky nemají dostupné akce.
}

export default function RecurringClientPage({
  data,
  walletId,
}: {
  data: RecurringPageData;
  walletId: string;
}) {
  const router =
    useRouter();

  const [
    showEnded,
    setShowEnded,
  ] =
    useState(
      false,
    );

  const [
    modalState,
    setModalState,
  ] =
    useState<ModalState>({
      isOpen:
        false,

      item:
        null,
    });

  const [
    rescheduleItem,
    setRescheduleItem,
  ] =
    useState<
      RecurringTransaction | null
    >(
      null,
    );

  const [
    pendingAction,
    setPendingAction,
  ] =
    useState<
      PendingAction | null
    >(
      null,
    );

  const currentItems =
    data.items.filter(
      (item) =>
        item.status !==
        "ENDED",
    );

  const endedItems =
    data.items.filter(
      (item) =>
        item.status ===
        "ENDED",
    );

  const hasCurrentItems =
    currentItems.length >
    0;

  const openAdd = () => {
    setModalState({
      isOpen:
        true,

      item:
        null,
    });
  };

  const openEdit = (
    item: RecurringTransaction,
  ) => {
    setModalState({
      isOpen:
        true,

      item,
    });
  };

  const closeModal = () => {
    setModalState({
      isOpen:
        false,

      item:
        null,
    });
  };

  const openReschedule = (
    item: RecurringTransaction,
  ) => {
    /*
     * Běžný editační modal nejprve odpojíme.
     * Oba modaly tak nebudou otevřené současně.
     */
    closeModal();

    setRescheduleItem(
      item,
    );
  };

  const closeReschedule = () => {
    setRescheduleItem(
      null,
    );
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

    const confirmationMessage =
      getConfirmationMessage(
        item,
        action,
      );

    if (
      confirmationMessage &&
      !confirm(
        confirmationMessage,
      )
    ) {
      return;
    }

    setPendingAction({
      itemId:
        item.id,

      action,
    });

    try {
      switch (action) {
        case "pause": {
          await pauseRecurringTransaction(
            walletId,
            item.id,
          );

          break;
        }

        case "resume": {
          await resumeRecurringTransaction(
            walletId,
            item.id,
          );

          break;
        }

        case "end": {
          await endRecurringTransaction(
            walletId,
            item.id,
          );

          break;
        }

        case "delete": {
          await deleteRecurringTransaction(
            walletId,
            item.id,
          );

          break;
        }
      }

      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error &&
          error.message
          ? error.message
          : actionErrorMessages[
              action
            ],
      );
    } finally {
      setPendingAction(
        null,
      );
    }
  };

  return (
    <div className="pb-24">
      {hasCurrentItems ? (
        <div className="space-y-8">
          {STATUS_GROUPS.map(
            (
              group,
            ) => {
              const groupItems =
                currentItems.filter(
                  (item) =>
                    item.status ===
                    group.status,
                );

              if (
                groupItems.length ===
                0
              ) {
                return null;
              }

              return (
                <section
                  key={
                    group.status
                  }
                >
                  <div className="px-4 py-3 md:px-6">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
                      {
                        group.title
                      }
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
                      {groupItems.map(
                        (item) => (
                          <RecurringRow
                            key={
                              item.id
                            }
                            item={
                              item
                            }
                            pendingAction={
                              pendingAction
                                ?.itemId ===
                              item.id
                                ? pendingAction.action
                                : null
                            }
                            onEdit={() =>
                              openEdit(
                                item,
                              )
                            }
                            onPause={() =>
                              handleAction(
                                item,
                                "pause",
                              )
                            }
                            onResume={() =>
                              handleAction(
                                item,
                                "resume",
                              )
                            }
                            onEnd={() =>
                              handleAction(
                                item,
                                "end",
                              )
                            }
                            onDelete={() =>
                              handleAction(
                                item,
                                "delete",
                              )
                            }
                          />
                        ),
                      )}
                    </div>
                  </div>
                </section>
              );
            },
          )}
        </div>
      ) : (
        <BudgerEmptyState
          title="Žádné aktivní pravidelné platby"
          description="Přidejte nový plán tlačítkem níže. Ukončené plány zůstávají dostupné v archivu."
        />
      )}

      {endedItems.length >
        0 && (
        <section className="mt-8">
          <button
            type="button"
            onClick={() =>
              setShowEnded(
                (current) =>
                  !current,
              )
            }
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
            aria-expanded={
              showEnded
            }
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
                {endedItems.map(
                  (item) => (
                    <RecurringRow
                      key={
                        item.id
                      }
                      item={
                        item
                      }
                      pendingAction={
                        null
                      }
                      onEdit={
                        noop
                      }
                      onPause={
                        noop
                      }
                      onResume={
                        noop
                      }
                      onEnd={
                        noop
                      }
                      onDelete={
                        noop
                      }
                    />
                  ),
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <FloatingActionButton
        actions={
          ACTIONS
        }
        onAction={(
          id,
        ) => {
          if (
            id ===
            "add-recurring"
          ) {
            openAdd();
          }
        }}
      />

      {modalState.isOpen && (
        <RecurringModal
          key={
            modalState.item
              ?.id ??
            "new"
          }
          isOpen
          onClose={
            closeModal
          }
          onReschedule={
            openReschedule
          }
          item={
            modalState.item
          }
          walletId={
            walletId
          }
          categories={
            data.categories
          }
        />
      )}

      {rescheduleItem && (
        <RescheduleRecurringModal
          key={
            rescheduleItem.id
          }
          item={
            rescheduleItem
          }
          walletId={
            walletId
          }
          onClose={
            closeReschedule
          }
          onSaved={() => {
            closeReschedule();
            router.refresh();
          }}
        />
      )}
    </div>
  );
}