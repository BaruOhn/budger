// src/features/assistant/components/AssistantHistoryModal.tsx

"use client";

import { X } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { cn } from "@/lib/utils";

import type {
  AssistantConversationListItem,
} from "../types";

import AssistantConversationList from "./AssistantConversationList";

interface AssistantHistoryModalProps {
  isOpen: boolean;
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  isLoading: boolean;
  onClose: () => void;
  onSelectConversation: (
    conversationId: string,
  ) => void;
  onRenameConversation: (
    conversation: AssistantConversationListItem,
  ) => void;
  onDeleteConversation: (
    conversationId: string,
  ) => void;
}

export default function AssistantHistoryModal({
  isOpen,
  conversations,
  activeConversationId,
  isLoading,
  onClose,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}: AssistantHistoryModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Historie konverzací"
      className="
        lg:max-h-[min(80dvh,44rem)]
        lg:w-[min(640px,calc(100vw-2rem))]
      "
      contentClassName="
        flex min-h-0 flex-col
        overflow-hidden
        p-0 pb-0 md:p-0
      "
    >
      <header
        className={cn(
          "flex shrink-0",
          "items-center justify-between gap-4",
          "border-b border-border",
          "px-5 py-4 md:px-6 md:py-5",
        )}
      >
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Historie
          </p>

          <h2 className="truncate text-xl font-black text-foreground">
            Předchozí konverzace
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={cn(
            "flex size-10 shrink-0",
            "items-center justify-center",
            "rounded-3xl",
            "bg-surface-subtle",
            "text-foreground-muted",
            "transition-colors",
            "hover:bg-surface-hover",
            "hover:text-foreground",
          )}
          aria-label="Zavřít historii"
        >
          <X size={18} />
        </button>
      </header>

      <div
        className={cn(
          "min-h-0 flex-1",
          "overflow-y-auto",
          "overscroll-contain",
          "p-4 md:p-5",
        )}
      >
        <AssistantConversationList
          conversations={conversations}
          activeConversationId={
            activeConversationId
          }
          isLoading={isLoading}
          onSelectConversation={
            onSelectConversation
          }
          onRenameConversation={
            onRenameConversation
          }
          onDeleteConversation={
            onDeleteConversation
          }
        />
      </div>
    </Modal>
  );
}