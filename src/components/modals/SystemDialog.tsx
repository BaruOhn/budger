"use client";

import { useId, useState } from "react";

import DialogModal from "@/components/modals/DialogModal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";

import type { DialogRequest } from "./dialog.types";

interface SystemDialogProps {
  request: DialogRequest;

  onAlertClose: () => void;

  onConfirmResolve: (confirmed: boolean) => void;

  onPromptResolve: (value: string | null) => void;
}

export default function SystemDialog({
  request,

  onAlertClose,
  onConfirmResolve,
  onPromptResolve,
}: SystemDialogProps) {
  const promptFormId = useId();
  const promptInputId = useId();

  const promptOptions = request.kind === "prompt" ? request.options : null;

  const [promptValue, setPromptValue] = useState(
    promptOptions?.defaultValue ?? "",
  );

  const [promptError, setPromptError] = useState<string | null>(null);

  if (request.kind === "alert") {
    const {
      title,
      description,
      tone = "info",
      confirmLabel = "Rozumím",
    } = request.options;

    return (
      <DialogModal
        isOpen
        onClose={onAlertClose}
        role="alertdialog"
        tone={tone}
        title={title}
        description={description}
        footer={
          <Button
            type="button"
            variant="primary"
            data-autofocus
            onClick={onAlertClose}
          >
            {confirmLabel}
          </Button>
        }
      />
    );
  }

  if (request.kind === "confirm") {
    const {
      title,
      description,
      tone = "primary",
      confirmLabel = "Potvrdit",
      cancelLabel = "Zrušit",
    } = request.options;

    return (
      <DialogModal
        isOpen
        onClose={() => onConfirmResolve(false)}
        role="alertdialog"
        tone={tone}
        title={title}
        description={description}
        footer={
          <>
            <Button
              type="button"
              variant={tone === "danger" ? "dangerSolid" : "primary"}
              onClick={() => onConfirmResolve(true)}
            >
              {confirmLabel}
            </Button>

            <Button
              type="button"
              variant="secondary"
              data-autofocus
              onClick={() => onConfirmResolve(false)}
            >
              {cancelLabel}
            </Button>
          </>
        }
      />
    );
  }

  const {
    title,
    description,
    label,

    placeholder,

    required = true,
    trim = true,
    maxLength,

    confirmLabel = "Potvrdit",
    cancelLabel = "Zrušit",

    validate,
  } = request.options;

  const handlePromptSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const value = trim ? promptValue.trim() : promptValue;

    if (required && !value) {
      setPromptError("Vyplň prosím toto pole.");

      return;
    }

    const validationError = validate?.(value) ?? null;

    if (validationError) {
      setPromptError(validationError);
      return;
    }

    onPromptResolve(value);
  };

  return (
    <DialogModal
      isOpen
      onClose={() => onPromptResolve(null)}
      title={title}
      description={description}
      tone="primary"
      footer={
        <>
          <Button type="submit" form={promptFormId} variant="primary">
            {confirmLabel}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => onPromptResolve(null)}
          >
            {cancelLabel}
          </Button>
        </>
      }
    >
      <form id={promptFormId} noValidate onSubmit={handlePromptSubmit}>
        <Field
          label={label}
          htmlFor={promptInputId}
          required={required}
          error={promptError}
        >
          <TextInput
            type="text"
            value={promptValue}
            placeholder={placeholder}
            maxLength={maxLength}
            data-autofocus
            // Předvyplněná hodnota se označí, aby šla rovnou přepsat.
            onFocus={(event) => event.target.select()}
            aria-required={required}
            onChange={(event) => {
              setPromptValue(event.target.value);

              if (promptError) {
                setPromptError(null);
              }
            }}
          />
        </Field>
      </form>
    </DialogModal>
  );
}
