"use client";

import { useId, useState, type SubmitEvent } from "react";

import Modal from "@/components/modals/Modal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { useServerAction } from "@/components/ui/use-server-action";

import { renameAssistantConversation } from "../actions";
import { MAX_CONVERSATION_TITLE_LENGTH } from "../constants";
import type { AssistantConversationListItem } from "../types";

/**
 * Vykreslí okno úpravy otevřené konverzace s názvem a v patičce akcemi
 * Smazat a Uložit změny, stejně jako úprava ostatních položek.
 */
export default function AssistantConversationModal({
  walletId,
  conversationId,
  title,
  onClose,
  onRenamed,
  onDelete,
}: {
  walletId: string;
  conversationId: string;
  title: string;
  onClose: () => void;
  onRenamed: (conversation: AssistantConversationListItem) => void;
  onDelete: () => void;
}) {
  const formId = useId();
  const [value, setValue] = useState(title);
  const { run, isPending, error, setError } = useServerAction();

  // Rozepsaný název okno bez dotazu nezavře.
  const isDirty = useIsDirty({ value });

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = value.trim().replace(/\s+/g, " ");

    if (!normalized) {
      setError("Zadej název konverzace.");

      return;
    }

    if (normalized === title) {
      onClose();

      return;
    }

    void run(
      () => renameAssistantConversation(walletId, conversationId, normalized),
      {
        onSuccess: (conversation) => {
          onRenamed(conversation);
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({ onDelete, disabled: isPending })}
      isOpen
      onClose={onClose}
      size="sm"
      fitContent
      busy={isPending}
      title="Upravit konverzaci"
      footer={
        <Button
          variant="primary"
          size="xl"
          type="submit"
          form={formId}
          disabled={isPending}
        >
          {isPending ? "Ukládám…" : "Uložit změny"}
        </Button>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-6"
      >
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}

        <Field
          label="Název konverzace"
          htmlFor="conversation-title"
          description={`${value.length}/${MAX_CONVERSATION_TITLE_LENGTH} znaků`}
        >
          <TextInput
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={MAX_CONVERSATION_TITLE_LENGTH}
            disabled={isPending}
            data-autofocus
            required
          />
        </Field>
      </form>
    </Modal>
  );
}
