"use client";

import { useId, useState, useTransition, type FormEvent } from "react";

import { Archive } from "lucide-react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";

import { DEFAULT_COLOR } from "@/lib/defaultColors";

import { createTag, updateTag } from "../actions";

import { MAX_TAG_NAME_LENGTH } from "../constants";

import type { Tag } from "../types";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;

  tag?: Tag | null;
  walletId: string;

  /*
   * Akce s uloženou položkou v patičce okna úpravy (rozhodnutí 27):
   * používanou jde jen archivovat, nepoužitou trvale smazat.
   */
  onArchive?: () => void;
  onDelete?: () => void;
}

interface TagFormErrors {
  name?: string;
  form?: string;
}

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

  const [errors, setErrors] = useState<TagFormErrors>({});

  const [isPending, startTransition] = useTransition();

  // Barva ve vlastním dílčím pohledu (rozhodnutí 25).
  const subView = useSubView<AppearanceView>();

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    subView.reset();
    onClose();
  };

  const handleNameChange = (value: string) => {
    setName(value);

    setErrors((current) => {
      if (!current.name && !current.form) {
        return current;
      }

      return { ...current, name: undefined, form: undefined };
    });
  };

  const handleColorChange = (nextColor: string) => {
    setColor(nextColor);
    subView.back();

    setErrors((current) => {
      if (!current.form) {
        return current;
      }

      return { ...current, form: undefined };
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setErrors({ name: "Zadej název štítku." });

      window.requestAnimationFrame(() => {
        document.getElementById("tag-name")?.focus();
      });

      return;
    }

    if (trimmedName.length > MAX_TAG_NAME_LENGTH) {
      setErrors({
        name: `Název může mít maximálně ${MAX_TAG_NAME_LENGTH} znaků.`,
      });

      window.requestAnimationFrame(() => {
        document.getElementById("tag-name")?.focus();
      });

      return;
    }

    setErrors({});

    startTransition(async () => {
      const payload = { name: trimmedName, color };

      const result =
        isEditing && tag
          ? await updateTag(walletId, tag.id, payload)
          : await createTag(walletId, payload);

      if (!result.ok) {
        setErrors({ form: result.error });

        return;
      }

      onSaved();
    });
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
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
            size="lg"
            type="submit"
            form={formId}
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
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
          className="
          flex min-w-0 w-full
          flex-col gap-6
        "
        >
          {errors.form && (
            <InlineAlert tone="danger" title="Štítek se nepodařilo uložit">
              {errors.form}
            </InlineAlert>
          )}

          <Field
            label="Název štítku"
            htmlFor="tag-name"
            required
            error={errors.name}
            description={`${name.length}/${MAX_TAG_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isPending}
              maxLength={MAX_TAG_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Dovolená, Vedlejšák..."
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
