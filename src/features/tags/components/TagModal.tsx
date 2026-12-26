"use client";

import { useId, useState, type SubmitEvent } from "react";
import { Archive } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { useServerAction } from "@/components/ui/use-server-action";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import { DEFAULT_COLOR } from "@/lib/default-colors";

import { createTag, updateTag } from "../actions";
import { MAX_TAG_NAME_LENGTH } from "../constants";
import type { Tag } from "../types";

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  // Bez štítku okno štítek vytváří.
  tag?: Tag | null;
  walletId: string;
  // Akce v hlavičce okna úpravy; rodič předá jen tu, která platí.
  onArchive?: () => void;
  onDelete?: () => void;
}

/**
 * Vykreslí okno nového štítku, nebo úpravy existujícího.
 */
export default function TagModal({
  isOpen,
  onClose,
  onSaved,
  tag,
  walletId,
  onArchive,
  onDelete,
}: TagModalProps) {
  const formId = useId();
  const isEditing = Boolean(tag);
  const [name, setName] = useState(() => tag?.name ?? "");
  const [color, setColor] = useState(() => tag?.color || DEFAULT_COLOR);
  const [nameError, setNameError] = useState<string | null>(null);
  const { run, isPending, error, setError } = useServerAction();
  const subView = useSubView<AppearanceView>();

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setNameError(null);
    setError(null);
    subView.reset();
    onClose();
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setNameError(null);
    setError(null);
  };

  const handleColorChange = (nextColor: string) => {
    setColor(nextColor);
    subView.back();
    setError(null);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedName = name.trim();
    const nextNameError = !trimmedName
      ? "Zadej název štítku."
      : trimmedName.length > MAX_TAG_NAME_LENGTH
        ? `Název může mít maximálně ${MAX_TAG_NAME_LENGTH} znaků.`
        : null;

    setNameError(nextNameError);

    if (nextNameError) {
      window.requestAnimationFrame(() => {
        document.getElementById("tag-name")?.focus();
      });

      return;
    }

    const payload = { name: trimmedName, color };

    void run(
      () =>
        tag
          ? updateTag(walletId, tag.id, payload)
          : createTag(walletId, payload),
      { onSuccess: onSaved },
    );
  };

  const isDirty = useIsDirty({ name, color });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        actions:
          isEditing && onArchive
            ? [{ label: "Archivovat", icon: Archive, onClick: onArchive }]
            : [],
        onDelete: isEditing ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      fitContent
      title={
        subView.isForm
          ? isEditing
            ? "Upravit štítek"
            : "Nový štítek"
          : APPEARANCE_VIEW_TITLES.color
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
          <Button
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending}
          >
            {isPending
              ? "Ukládám…"
              : isEditing
                ? "Uložit změny"
                : "Vytvořit štítek"}
          </Button>
        )
      }
    >
      {subView.isForm ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex w-full min-w-0 flex-col gap-6"
        >
          {error && (
            <InlineAlert tone="danger" title="Štítek se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}

          <Field
            label="Název štítku"
            htmlFor="tag-name"
            required
            error={nameError}
            description={`${name.length}/${MAX_TAG_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isPending}
              maxLength={MAX_TAG_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Dovolená, Vedlejšák…"
            />
          </Field>

          <AppearanceTiles
            idPrefix="tag"
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />
        </form>
      ) : (
        <AppearanceSubView
          view="color"
          color={color}
          onColorChange={handleColorChange}
        />
      )}
    </Modal>
  );
}
