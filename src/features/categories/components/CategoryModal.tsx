"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { TRANSACTION_TYPE_OPTIONS } from "@/components/ui/transactionTypeOptions";

import CategoryIconPickerView from "./CategoryIconPickerView";
import { ColorPicker } from "@/components/ui/ColorPicker";

import { cn } from "@/lib/utils";
import { DEFAULT_COLOR } from "@/lib/defaultColors";

import { createCategory, updateCategory } from "../actions";

import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";

import type { Category, TransactionType } from "../types";

import CategoryIconPicker from "./CategoryIconPicker";

import { MAX_CATEGORY_NAME_LENGTH } from "../constants";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;

  category?: Category | null;

  walletId: string;
}

interface CategoryFormErrors {
  name?: string;
  form?: string;
}

type CategoryModalView = "form" | "icon-picker";

export default function CategoryModal({
  isOpen,
  onClose,
  onSaved,
  category,
  walletId,
}: CategoryModalProps) {
  const formId = useId();
  const iconPickerTriggerRef = useRef<HTMLButtonElement>(null);

  const [view, setView] = useState<CategoryModalView>("form");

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
    setView("form");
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

  const returnToForm = () => {
    setView("form");

    window.requestAnimationFrame(() => {
      iconPickerTriggerRef.current?.focus();
    });
  };

  const handleIconChange = (nextIcon: CategoryIconId) => {
    clearFormError();
    setIcon(nextIcon);
    returnToForm();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        view === "form"
          ? isEditing
            ? "Upravit kategorii"
            : "Nová kategorie"
          : "Vybrat ikonu"
      }
      description={
        view === "form" &&
        isEditing &&
        hasUsage &&
        "Název, ikona a barva se změní také v historických záznamech."
      }
      onBack={view === "form" ? undefined : returnToForm}
      backLabel="Zpět do formuláře kategorie"
      footer={
        view === "form" ? (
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
      {view === "form" ? (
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
            <input
              id="cat-name"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isPending}
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              data-autofocus
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? "cat-name-error" : "cat-name-description"
              }
              className={cn(
                "w-full bg-transparent",
                "font-bold text-foreground",
                "outline-none",
                "placeholder:text-foreground-disabled",
                "disabled:cursor-not-allowed",
                "disabled:opacity-60",
              )}
              placeholder="Např. Fitness, Mazlíčci..."
            />
          </Field>

          <CategoryIconPicker
            ref={iconPickerTriggerRef}
            value={icon}
            color={color}
            disabled={isPending}
            onOpen={() => setView("icon-picker")}
          />

          <ColorPicker
            value={color}
            onChange={handleColorChange}
            label="Barva"
            disabled={isPending}
          />
        </form>
      ) : (
        <CategoryIconPickerView
          value={icon}
          color={color}
          onChange={handleIconChange}
        />
      )}
    </Modal>
  );
}
