import type { ReactNode } from "react";

export type DialogTone =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "danger";

export interface AlertDialogOptions {
  title: string;
  description: ReactNode;

  tone?: DialogTone;
  confirmLabel?: string;
}

export interface ConfirmDialogOptions {
  title: string;
  description: ReactNode;

  tone?: DialogTone;

  confirmLabel?: string;
  cancelLabel?: string;
}

export interface PromptDialogOptions {
  title: string;
  description?: ReactNode;

  label: string;

  defaultValue?: string;
  placeholder?: string;

  required?: boolean;
  trim?: boolean;
  maxLength?: number;

  confirmLabel?: string;
  cancelLabel?: string;

  validate?: (
    value: string,
  ) => string | null;
}

export interface DialogApi {
  alert: (
    options: AlertDialogOptions,
  ) => Promise<void>;

  confirm: (
    options: ConfirmDialogOptions,
  ) => Promise<boolean>;

  prompt: (
    options: PromptDialogOptions,
  ) => Promise<string | null>;
}

interface DialogRequestBase {
  id: number;
}

export type DialogRequest =
  | (DialogRequestBase & {
      kind: "alert";
      options: AlertDialogOptions;
      resolve: () => void;
    })
  | (DialogRequestBase & {
      kind: "confirm";
      options: ConfirmDialogOptions;
      resolve: (
        confirmed: boolean,
      ) => void;
    })
  | (DialogRequestBase & {
      kind: "prompt";
      options: PromptDialogOptions;
      resolve: (
        value: string | null,
      ) => void;
    });