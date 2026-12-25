"use client";

import Modal from "@/components/modals/Modal";

import type { AssistantConversationListItem } from "../types";
import AssistantConversationList from "./AssistantConversationList";

/** Vykreslí okno s historií konverzací. */
export default function AssistantHistoryModal({
  isOpen,
  conversations,
  activeConversationId,
  isLoading,
  onClose,
  onSelectConversation,
}: {
  isOpen: boolean;
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  isLoading: boolean;
  onClose: () => void;
  onSelectConversation: (conversationId: string) => void;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Předchozí konverzace"
      size="lg"
      closeButtonLabel="Zavřít historii"
      // Okno nepřesáhne 44 rem, dlouhý seznam se posouvá uvnitř.
      className="md:max-h-[min(80dvh,44rem)]"
    >
      <AssistantConversationList
        conversations={conversations}
        activeConversationId={activeConversationId}
        isLoading={isLoading}
        onSelectConversation={onSelectConversation}
      />
    </Modal>
  );
}
