"use client";

import { useState, type SubmitEvent } from "react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import SectionHeading from "@/components/ui/SectionHeading";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { cn } from "@/lib/utils";

import { changePassword } from "../actions";

export default function ChangePasswordForm({
  cardEdge = "bleed",
}: {
  cardEdge?: "full" | "bleed";
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const { run, isPending, error } = useServerAction();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    void run(() => changePassword(currentPassword, newPassword), {
      /*
       * Změna hesla zneplatnila všechna přihlášení včetně tohoto.
       * Odhlášením smažeme cookie a pošleme uživatele na přihlášení.
       */
      onSuccess: () => signOut({ redirectTo: "/login" }),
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
