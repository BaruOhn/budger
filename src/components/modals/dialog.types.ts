import type { ReactNode } from "react";

export interface AlertDialogOptions {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
}

export interface ConfirmDialogOptions {
  title: string;
  description: ReactNode;
  // `danger` a `warning` vybírají barvu potvrzovacího tlačítka.
  tone?: "primary" | "warning" | "danger";
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface DialogApi {
  alert: (options: AlertDialogOptions) => Promise<void>;
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
}

export type DialogRequest = { id: number } & (
  | { kind: "alert"; options: AlertDialogOptions; resolve: () => void }
  | {
      kind: "confirm";
      options: ConfirmDialogOptions;
      resolve: (confirmed: boolean) => void;
    }
);
