"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import { ArrowLeft } from "lucide-react";

import CategoryIconPickerView from "./CategoryIconPickerView";
import { ColorPicker } from "@/components/ui/ColorPicker";

import { cn } from "@/lib/utils";
import { DEFAULT_COLOR } from "@/lib/defaultColors";

import { createCategory, updateCategory } from "../actions";

import {
  getDefaultCategoryIconId,
  type CategoryIconId,
} from "../category-icon-preset";

import type { Category, CategoryType } from "../types";

import CategoryIconPicker from "./CategoryIconPicker";

import {
  MAX_CATEGORY_NAME_LENGTH,
} from "../constants";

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
  const titleId = useId();

  const iconPickerTriggerRef = useRef<HTMLButtonElement>(null);

  const [view, setView] = useState<CategoryModalView>("form");

  const isEditing = category !== null && category !== undefined;

  const hasUsage = (category?.usage.total ?? 0) > 0;

  const typeIsLocked = isEditing && hasUsage;

  const [type, setType] = useState<CategoryType>(category?.type ?? "expense");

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

      return {
        ...current,
        form: undefined,
      };
    });
  };

  const handleNameChange = (value: string) => {
    setName(value);

    setErrors((current) => {
      if (!current.name && !current.form) {
        return current;
      }

      return {
        ...current,
        name: undefined,
        form: undefined,
      };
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
      setErrors({
        name: "Zadejte název kategorie.",
      });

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
      try {
        const payload = {
          name: trimmedName,
          type,
          icon,
          color,
        };

        if (category) {
          await updateCategory(walletId, category.id, payload);
        } else {
          await createCategory(walletId, payload);
        }

        onSaved();
      } catch (error) {
        console.error("Chyba při ukládání kategorie:", error);

        setErrors({
          form:
            error instanceof Error && error.message
              ? error.message
              : "Při ukládání kategorie došlo k neočekávané chybě.",
        });
      }
    });
  };

  const handleTypeChange = (nextType: CategoryType) => {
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
      ariaLabelledBy={titleId}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      header={
        view === "form" ? (
          <div className="text-center">
            <h2
              id={titleId}
              className="
          text-2xl font-black
          tracking-tight
          text-foreground
        "
            >
              {isEditing ? "Upravit kategorii" : "Nová kategorie"}
            </h2>

            {isEditing && hasUsage && (
              <p className="mt-2 text-sm font-medium leading-relaxed text-foreground-muted">
                Název, ikona a barva se změní také v historických záznamech.
              </p>
            )}
          </div>
        ) : (
          <div className="relative flex min-h-10 items-center justify-center">
            <button
              type="button"
              onClick={returnToForm}
              aria-label="Zpět do formuláře kategorie"
              className="
          absolute left-0
          flex size-10
          items-center justify-center
          rounded-full
          text-foreground-muted
          transition-colors
          hover:bg-surface-hover
          hover:text-foreground
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-inset
          focus-visible:ring-focus-ring
        "
            >
              <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
            </button>

            <h2
              id={titleId}
              className="
          text-xl font-black
          tracking-tight
          text-foreground
        "
            >
              Vybrat ikonu
            </h2>
          </div>
        )
      }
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

          <div className={cn("flex rounded-3xl", "bg-surface-subtle p-1")}>
            {(["expense", "income"] as const).map((itemType) => {
              const isActive = type === itemType;

              return (
                <button
                  key={itemType}
                  type="button"
                  onClick={() => handleTypeChange(itemType)}
                  disabled={isPending || typeIsLocked}
                  title={
                    typeIsLocked
                      ? "Typ používané kategorie nelze změnit."
                      : undefined
                  }
                  className={cn(
                    "flex-1 rounded-3xl",
                    "py-2.5",
                    "text-sm font-black",
                    "transition-[background-color,color,box-shadow]",
                    "disabled:cursor-not-allowed",

                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground-muted hover:bg-surface-hover hover:text-foreground",

                    typeIsLocked && !isActive && "opacity-50",
                  )}
                >
                  {itemType === "expense" ? "Výdaj" : "Příjem"}
                </button>
              );
            })}
          </div>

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
