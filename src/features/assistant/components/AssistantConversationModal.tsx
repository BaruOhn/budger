"use client";

import { useId, useState, type FormEvent } from "react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";

const MAX_TITLE_LENGTH = 80;

/**
 * Úprava otevřené konverzace (rozhodnutí 27): stejné okno jako úprava
 * ostatních položek – název a v patičce Smazat | Uložit změny. Otevírá
 * ho tlačítko Upravit v hlavičce Asistenta; řádky v historii jen
 * otevírají konverzaci.
 */
export default function AssistantConversationModal({
  title,
  onClose,
  onRename,
  onDelete,
}: {
  title: string;
  onClose: () => void;
  // Vrací chybu k zobrazení, nebo null při úspěchu.
  onRename: (title: string) => Promise<string | null>;
  onDelete: () => void;
}) {
  const formId = useId();

  const [value, setValue] = useState(title);

  const [error, setError] = useState<string | null>(null);

  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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

    setIsPending(true);
    setError(null);

    const renameError = await onRename(normalized);

    setIsPending(false);

    if (renameError) {
      setError(renameError);

      return;
    }

    onClose();
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({ value });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: onDelete,
        disabled: isPending,
      })}
      isOpen
      onClose={onClose}
      size="sm"
      fitContent
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title="Upravit konverzaci"
      footer={
        <Button
          variant="primary"
          size="lg"
          type="submit"
          form={formId}
          disabled={isPending}
          className="h-16 w-full text-lg"
        >
          {isPending ? "Ukládám..." : "Uložit změny"}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}

        <Field label="Název konverzace" htmlFor="conversation-title">
          <TextInput
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            disabled={isPending}
            data-autofocus
            required
          />
        </Field>
      </form>
    </Modal>
  );
}
