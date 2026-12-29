"use client";

import { useState } from "react";
import { Archive } from "lucide-react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { focusFieldAfterRender } from "@/components/ui/form/field-control";
import NameField from "@/components/ui/form/NameField";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transaction-type-options";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { recordNameError } from "@/lib/record-name";
import { cn } from "@/lib/utils";

import { createCategory, updateCategory } from "../actions";
import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";
import type { Category, TransactionType } from "../types";
import {
  AppearanceTiles,
  getColorSubView,
  getIconSubView,
  type AppearanceView,
} from "./AppearancePicker";

interface CategoryModalProps {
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
  onClose,
  onSaved,
  category,
  walletId,
  onArchive,
  onDelete,
}: CategoryModalProps) {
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

  const handleSubmit = () => {
    const nextNameError = recordNameError(name, "kategorie");

    setNameError(nextNameError);

    if (nextNameError) {
      focusFieldAfterRender("cat-name");

      return;
    }

    const payload = { name: name.trim(), type, icon, color };

    void run(
      () =>
        category
          ? updateCategory(walletId, category.id, payload)
          : createCategory(walletId, payload),
      { onSuccess: onSaved },
    );
  };

  const handleTypeChange = (nextType: TransactionType) => {
    if (typeIsLocked) {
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
    <FormModal
      title={isEditing ? "Upravit kategorii" : "Nová kategorie"}
      submitLabel={isEditing ? "Uložit změny" : "Vytvořit kategorii"}
      error={error}
      errorTitle="Kategorii se nepodařilo uložit"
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
      subViews={{
        icon: getIconSubView({ icon, color, onChange: handleIconChange }),
        color: getColorSubView(color, handleColorChange),
      }}
    >
      {/* U zamčeného typu necháme vybranou volbu vidět, druhou vypneme. */}
      <SegmentedControl
        ariaLabel="Typ kategorie"
        fullWidth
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

      <NameField
        id="cat-name"
        label="Název kategorie"
        value={name}
        onChange={handleNameChange}
        error={nameError}
        placeholder="Např. Fitness, Mazlíčci…"
        autoFocus
      />

      <AppearanceTiles
        idPrefix="category"
        icon={icon}
        color={color}
        onOpen={subView.open}
      />
    </FormModal>
  );
}
