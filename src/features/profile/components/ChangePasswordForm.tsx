"use client";

import { useState, useTransition } from "react";

import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";

import { changePassword } from "../actions";

const inputClassName = `
  w-full
  bg-transparent
  font-bold
  text-foreground
  outline-none
  placeholder:text-foreground-disabled
`;

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");

  const [newPassword, setNewPassword] = useState("");

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    startTransition(async () => {
      const result = await changePassword(currentPassword, newPassword);

      if (!result.ok) {
        setError(result.error);

        return;
      }

      /*
       * Změna hesla zneplatnila všechna přihlášení včetně tohoto.
       * Odhlášení smaže cookie a pošle uživatele na přihlášení.
       */
      await signOut({ redirectTo: "/login" });
    });
  };

  return (
    <section>
      <div className="mb-3 px-1">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
          Změna hesla
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="
          rounded-3xl
          bg-surface
          p-5
          md:p-7
        "
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Současné heslo" htmlFor="changeCurrentPassword">
            <input
              id="changeCurrentPassword"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              autoComplete="current-password"
              className={inputClassName}
            />
          </Field>

          <Field label="Nové heslo" htmlFor="changeNewPassword">
            <input
              id="changeNewPassword"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={PASSWORD_MIN_LENGTH}
              autoComplete="new-password"
              className={inputClassName}
            />
          </Field>
        </div>

        <div className="mt-6 flex min-h-12 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            aria-live="polite"
            className="min-h-6 text-sm font-bold text-danger"
          >
            {error ?? (
              <span className="font-medium text-foreground-muted">
                Po změně hesla budete odhlášeni ze všech zařízení.
              </span>
            )}
          </p>

          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending}
            className="h-12 w-full sm:w-auto"
          >
            {isPending ? "Měním heslo..." : "Změnit heslo"}
          </Button>
        </div>
      </form>
    </section>
  );
}
