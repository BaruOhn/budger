"use client";

import Modal from "@/components/modals/Modal";

import type { AssistantConversationListItem } from "../types";

import AssistantConversationList from "./AssistantConversationList";

interface AssistantHistoryModalProps {
  isOpen: boolean;
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  isLoading: boolean;
  onClose: () => void;
  onSelectConversation: (conversationId: string) => void;
}

export default function AssistantHistoryModal({
  isOpen,
  conversations,
  activeConversationId,
  isLoading,
  onClose,
  onSelectConversation,
}: AssistantHistoryModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Předchozí konverzace"
      size="lg"
      closeButtonLabel="Zavřít historii"
      // Dlouhý seznam se posouvá uvnitř okna, které nepřesáhne 44rem.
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
