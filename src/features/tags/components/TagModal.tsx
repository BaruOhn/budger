"use client";

import { useState } from "react";
import { Archive } from "lucide-react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { focusFieldAfterRender } from "@/components/ui/form/field-control";
import NameField from "@/components/ui/form/NameField";
import { useServerAction } from "@/components/ui/use-server-action";
import {
  AppearanceTiles,
  getColorSubView,
} from "@/features/categories/components/AppearancePicker";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { recordNameError } from "@/lib/record-name";

import { createTag, updateTag } from "../actions";
import type { Tag } from "../types";

interface TagModalProps {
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
  onClose,
  onSaved,
  tag,
  walletId,
  onArchive,
  onDelete,
}: TagModalProps) {
  const isEditing = Boolean(tag);
  const [name, setName] = useState(() => tag?.name ?? "");
  const [color, setColor] = useState(() => tag?.color || DEFAULT_COLOR);
  const [nameError, setNameError] = useState<string | null>(null);
  const { run, isPending, error, setError } = useServerAction();
  const subView = useSubView<"color">();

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

  const handleSubmit = () => {
    const nextNameError = recordNameError(name, "štítku");

    setNameError(nextNameError);

    if (nextNameError) {
      focusFieldAfterRender("tag-name");

      return;
    }

    const payload = { name: name.trim(), color };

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
    <FormModal
      title={isEditing ? "Upravit štítek" : "Nový štítek"}
      submitLabel={isEditing ? "Uložit změny" : "Vytvořit štítek"}
      size="sm"
      fitContent
      error={error}
      errorTitle="Štítek se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({
        actions:
          isEditing && onArchive
            ? [{ label: "Archivovat", icon: Archive, onClick: onArchive }]
            : [],
        onDelete: isEditing ? onDelete : undefined,
        disabled: isPending,
      })}
      subView={subView}
      subViews={{ color: getColorSubView(color, handleColorChange) }}
    >
      <NameField
        id="tag-name"
        label="Název štítku"
        value={name}
        onChange={handleNameChange}
        error={nameError}
        placeholder="Např. Dovolená, Vedlejšák…"
        autoFocus
      />

      <AppearanceTiles idPrefix="tag" color={color} onOpen={subView.open} />
    </FormModal>
  );
}
