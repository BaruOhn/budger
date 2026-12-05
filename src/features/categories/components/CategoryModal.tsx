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
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transactionTypeOptions";

import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "./AppearancePicker";

import { DEFAULT_COLOR } from "@/lib/defaultColors";

import { createCategory, updateCategory } from "../actions";

import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";

import type { Category, TransactionType } from "../types";

import { MAX_CATEGORY_NAME_LENGTH } from "../constants";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;

  category?: Category | null;

  walletId: string;

  /*
   * Akce s uloženou položkou v patičce okna úpravy (rozhodnutí 27):
   * používanou jde jen archivovat, nepoužitou trvale smazat.
   */
  onArchive?: () => void;
  onDelete?: () => void;
}

interface CategoryFormErrors {
  name?: string;
  form?: string;
}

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
  // Ikona a barva ve vlastních dílčích pohledech (rozhodnutí 25).
  const subView = useSubView<AppearanceView>();

  const isEditing = category !== null && category !== undefined;

  const hasUsage = (category?.usage.total ?? 0) > 0;

  const typeIsLocked = isEditing && hasUsage;

  const [type, setType] = useState<TransactionType>(
    category?.type ?? "expense",
  );

  const [name, setName] = useState(category?.name ?? "");

  const [icon, setIcon] = useState<CategoryIconId>(
    category?.icon ?? getDefaultCategoryIconId("expense"),
  );

  const [color, setColor] = useState(category?.color || DEFAULT_COLOR);

  const [errors, setErrors] = useState<CategoryFormErrors>({});

  const [isPending, startTransition] = useTransition();

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    subView.reset();
    onClose();
  };

  const clearFormError = () => {
    setErrors((current) => {
      if (!current.form) {
        return current;
      }

      return { ...current, form: undefined };
    });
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
    clearFormError();
    setColor(nextColor);
    subView.back();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setErrors({ name: "Zadej název kategorie." });

      window.requestAnimationFrame(() => {
        document.getElementById("cat-name")?.focus();
      });

      return;
    }

    if (trimmedName.length > MAX_CATEGORY_NAME_LENGTH) {
      setErrors({
        name: `Název může mít maximálně ${MAX_CATEGORY_NAME_LENGTH} znaků.`,
      });

      window.requestAnimationFrame(() => {
        document.getElementById("cat-name")?.focus();
      });

      return;
    }

    setErrors({});

    startTransition(async () => {
      const payload = { name: trimmedName, type, icon, color };

      const result = category
        ? await updateCategory(walletId, category.id, payload)
        : await createCategory(walletId, payload);

      if (!result.ok) {
        setErrors({ form: result.error });

        return;
      }

      onSaved();
    });
  };

  const handleTypeChange = (nextType: TransactionType) => {
    if (typeIsLocked || isPending) {
      return;
    }

    clearFormError();
    setType(nextType);

    if (!isEditing && (icon === "other-income" || icon === "other-expense")) {
      setIcon(getDefaultCategoryIconId(nextType));
    }
  };

  const handleIconChange = (nextIcon: CategoryIconId) => {
    clearFormError();
    setIcon(nextIcon);
    subView.back();
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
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
          className="
      flex min-w-0 w-full
      flex-col gap-6
    "
        >
          {errors.form && (
            <InlineAlert tone="danger" title="Kategorii se nepodařilo uložit">
              {errors.form}
            </InlineAlert>
          )}

          {/*
           * Typ používané kategorie nejde změnit: druhá volba je vypnutá,
           * vybraná zůstává vidět (MOD1a – společný přepínač).
           */}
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
            <p
              className="
              -mt-4
              text-xs font-medium
              leading-relaxed
              text-foreground-muted
            "
            >
              Typ kategorie už nelze změnit, protože je používaná v existujících
              záznamech.
            </p>
          )}

          <Field
            label="Název kategorie"
            htmlFor="cat-name"
            required
            error={errors.name}
            description={`${name.length}/${MAX_CATEGORY_NAME_LENGTH} znaků`}
          >
            <TextInput
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isPending}
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              data-autofocus
              required
              placeholder="Např. Fitness, Mazlíčci..."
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
