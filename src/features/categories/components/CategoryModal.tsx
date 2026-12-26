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
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { cn } from "@/lib/utils";

import { createCategory, updateCategory } from "../actions";
import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";
import { MAX_CATEGORY_NAME_LENGTH } from "../constants";
import type { Category, TransactionType } from "../types";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "./AppearancePicker";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  // Bez kategorie okno kategorii vytváří.
  category?: Category | null;
  walletId: string;
  // Akce v hlavičce okna úpravy; rodič předá jen tu, která platí.
  onArchive?: () => void;
  onDelete?: () => void;
}

/**
 * Vykreslí okno nové kategorie, nebo úpravy existující.
 */
export default function CategoryModal({
  isOpen,
  onClose,
  onSaved,
  category,
  walletId,
  onArchive,
  onDelete,
}: CategoryModalProps) {
  const formId = useId();
  const subView = useSubView<AppearanceView>();
  const isEditing = category !== null && category !== undefined;
  const typeIsLocked = isEditing && category.usage.total > 0;

  const [type, setType] = useState<TransactionType>(
    category?.type ?? "expense",
  );
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState<CategoryIconId>(
    category?.icon ?? getDefaultCategoryIconId("expense"),
  );
  const [color, setColor] = useState(category?.color || DEFAULT_COLOR);
  const [nameError, setNameError] = useState<string | null>(null);
  const { run, isPending, error, setError } = useServerAction();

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
    setError(null);
    setColor(nextColor);
    subView.back();
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedName = name.trim();
    const nextNameError = !trimmedName
      ? "Zadej název kategorie."
      : trimmedName.length > MAX_CATEGORY_NAME_LENGTH
        ? `Název může mít maximálně ${MAX_CATEGORY_NAME_LENGTH} znaků.`
        : null;

    setNameError(nextNameError);

    if (nextNameError) {
      window.requestAnimationFrame(() => {
        document.getElementById("cat-name")?.focus();
      });

      return;
    }

    const payload = { name: trimmedName, type, icon, color };

    void run(
      () =>
        category
          ? updateCategory(walletId, category.id, payload)
          : createCategory(walletId, payload),
      { onSuccess: onSaved },
    );
  };

  const handleTypeChange = (nextType: TransactionType) => {
    if (typeIsLocked || isPending) {
      return;
    }

    setError(null);
    setType(nextType);

    // Výchozí ikona „Ostatní“ se mění s typem, vybraná ikona zůstává.
    if (!isEditing && (icon === "other-income" || icon === "other-expense")) {
      setIcon(getDefaultCategoryIconId(nextType));
    }
  };

  const handleIconChange = (nextIcon: CategoryIconId) => {
    setError(null);
    setIcon(nextIcon);
    subView.back();
  };

  const isDirty = useIsDirty({ type, name, icon, color });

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
      size="md"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.isForm
          ? isEditing
            ? "Upravit kategorii"
            : "Nová kategorie"
          : APPEARANCE_VIEW_TITLES[subView.view as AppearanceView]
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      backLabel="Zpět do formuláře kategorie"
      footer={
        subView.isForm ? (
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
                : "Vytvořit kategorii"}
          </Button>
        ) : undefined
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
            <InlineAlert tone="danger" title="Kategorii se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}

          {/* U zamčeného typu necháme vybranou volbu vidět, druhou vypneme. */}
          <SegmentedControl
            ariaLabel="Typ kategorie"
            fullWidth
            disabled={isPending}
            value={type}
            onChange={handleTypeChange}
            options={TRANSACTION_TYPE_OPTIONS.map((option) => ({
              ...option,
              disabled: typeIsLocked && option.value !== type,
              title: typeIsLocked
                ? "Typ používané kategorie nelze změnit."
                : undefined,
            }))}
          />

          {typeIsLocked && (
            <p className={cn(TEXT.caption, "-mt-4 leading-relaxed")}>
              Typ kategorie už nelze změnit, protože je používaná v existujících
              záznamech.
            </p>
          )}

          <Field
            label="Název kategorie"
            htmlFor="cat-name"
            required
            error={nameError}
            description={`${name.length}/${MAX_CATEGORY_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isPending}
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Fitness, Mazlíčci…"
            />
          </Field>

          <AppearanceTiles
            idPrefix="category"
            icon={icon}
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />
        </form>
      ) : (
        <AppearanceSubView
          view={subView.view as AppearanceView}
          icon={icon}
          color={color}
          onIconChange={handleIconChange}
          onColorChange={handleColorChange}
        />
      )}
    </Modal>
  );
}
