"use client";

import { useState } from "react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import { useServerAction } from "@/components/ui/use-server-action";

import { renameAssistantConversation } from "../actions";
import { MAX_CONVERSATION_TITLE_LENGTH } from "../constants";
import type { AssistantConversationListItem } from "../types";

/**
 * Vykreslí okno úpravy otevřené konverzace: pole s názvem a v hlavičce
 * okna Smazat, stejně jako úprava ostatních položek.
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
  const [value, setValue] = useState(title);
  const { run, isPending, error, setError } = useServerAction();
  const { errors, showErrors, clearErrors } = useFormErrors<"title">(() =>
    setError(null),
  );

  // Rozepsaný název okno bez dotazu nezavře.
  const isDirty = useIsDirty({ value });

  const handleSubmit = () => {
    const normalized = value.trim().replace(/\s+/g, " ");

    if (showErrors({ title: normalized ? null : "Zadej název konverzace." })) {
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
    <FormModal
      title="Upravit konverzaci"
      submitLabel="Uložit změny"
      size="sm"
      fitContent
      error={error}
      errorTitle="Název se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({ onDelete, disabled: isPending })}
    >
      <Field
        label="Název konverzace"
        htmlFor="conversation-title"
        required
        error={errors.title}
        description={`${value.length}/${MAX_CONVERSATION_TITLE_LENGTH} znaků`}
      >
        <TextInput
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            clearErrors(["title"]);
          }}
          maxLength={MAX_CONVERSATION_TITLE_LENGTH}
          data-autofocus
          required
        />
      </Field>
    </FormModal>
  );
}
