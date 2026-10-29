"use client";

import { useId, useState, useTransition, type FormEvent } from "react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import { cn } from "@/lib/utils";
import { DEFAULT_COLOR } from "@/lib/defaultColors";

import { createTag, updateTag } from "../actions";

import { MAX_TAG_NAME_LENGTH } from "../constants";

import type { Tag } from "../types";

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;

  tag?: Tag | null;
  walletId: string;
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
}: TagModalProps) {
  const formId = useId();
  const titleId = useId();

  const isEditing = Boolean(tag);

  const [name, setName] = useState(() => tag?.name ?? "");

  const [color, setColor] = useState(() => tag?.color || DEFAULT_COLOR);

  const [errors, setErrors] = useState<TagFormErrors>({});

  const [isPending, startTransition] = useTransition();

  const handleClose = () => {
    if (isPending) {
      return;
    }

    setErrors({});
    onClose();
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
    setColor(nextColor);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setErrors({
        name: "Zadejte název štítku.",
      });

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
      try {
        const payload = {
          name: trimmedName,
          color,
        };

        if (isEditing && tag) {
          await updateTag(walletId, tag.id, payload);
        } else {
          await createTag(walletId, payload);
        }

        onSaved();
      } catch (error) {
        console.error("Chyba při ukládání štítku:", error);

        setErrors({
          form:
            error instanceof Error && error.message
              ? error.message
              : "Při ukládání štítku došlo k neočekávané chybě.",
        });
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      ariaLabelledBy={titleId}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      className="
        max-lg:h-auto
        max-lg:max-h-[calc(100dvh-1rem)]
      "
      header={
        <div className="text-center">
          <h2
            id={titleId}
            className="
              text-2xl font-black
              tracking-tight
              text-foreground
            "
          >
            {isEditing ? "Upravit štítek" : "Nový štítek"}
          </h2>

          <p
            className="
              mt-2
              text-sm font-medium
              leading-relaxed
              text-foreground-muted
            "
          >
            Štítky pomáhají seskupovat související transakce.
          </p>
        </div>
      }
      footer={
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
      }
    >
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
          <input
            id="tag-name"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            disabled={isPending}
            maxLength={MAX_TAG_NAME_LENGTH}
            data-autofocus
            required
            aria-invalid={Boolean(errors.name)}
            aria-describedby={
              errors.name ? "tag-name-error" : "tag-name-description"
            }
            className={cn(
              "w-full bg-transparent",
              "font-bold text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
              "disabled:cursor-not-allowed",
              "disabled:opacity-60",
            )}
            placeholder="Např. Dovolená, Vedlejšák..."
          />
        </Field>

        <ColorPicker
          value={color}
          onChange={handleColorChange}
          label="Barva štítku"
          disabled={isPending}
        />
      </form>
    </Modal>
  );
}
