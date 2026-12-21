"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import SectionHeading from "@/components/ui/SectionHeading";
import { TEXT } from "@/components/ui/typography";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { cn } from "@/lib/utils";

import { changePassword } from "../actions";

export default function ChangePasswordForm({
  cardEdge = "bleed",
}: {
  cardEdge?: "full" | "bleed";
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    startTransition(async () => {
      try {
        const result = await changePassword(currentPassword, newPassword);

        if (!result.ok) {
          setError(result.error);
          return;
        }

        /*
         * Změna hesla zneplatnila všechna přihlášení včetně tohoto.
         * Odhlášením smažeme cookie a pošleme uživatele na přihlášení.
         */
        await signOut({ redirectTo: "/login" });
      } catch {
        setError(CONNECTION_ERROR_MESSAGE);
      }
    });
  };

  return (
    <section>
      <SectionHeading title="Změna hesla" className="mb-0 min-h-15 py-4" />

      <Card
        as="form"
        edge={cardEdge}
        onSubmit={handleSubmit}
        className="@container"
      >
        <div className="grid gap-5 @xl:grid-cols-2">
          <Field label="Současné heslo" htmlFor="changeCurrentPassword">
            <TextInput
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </Field>

          <Field label="Nové heslo" htmlFor="changeNewPassword">
            <TextInput
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={PASSWORD_MIN_LENGTH}
              autoComplete="new-password"
            />
          </Field>
        </div>

        <div className="mt-6 flex min-h-12 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            aria-live="polite"
            className={cn(TEXT.text, "min-h-6 text-danger")}
          >
            {error ?? (
              <span className="text-foreground-muted">
                Po změně hesla se odhlásíš ze všech zařízení.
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
            {isPending ? "Měním heslo…" : "Změnit heslo"}
          </Button>
        </div>
      </Card>
    </section>
  );
}
