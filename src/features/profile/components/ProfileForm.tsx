"use client";

import { useState, useTransition } from "react";

import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { normalizeEmail } from "@/features/auth/validation";
import { cn } from "@/lib/utils";

import { updateProfile } from "../actions";

import type { UpdateProfileInput, UserProfileData } from "../types";

type Feedback =
  | { type: "success"; message: string }
  | { type: "error"; message: string }
  | null;

export default function ProfileForm({
  initialData,
}: {
  initialData: UserProfileData;
}) {
  const [form, setForm] = useState<UpdateProfileInput>({
    firstName: initialData.firstName,
    lastName: initialData.lastName,
    email: initialData.email,
    currentPassword: "",
  });

  // Naposledy uložený e-mail; podle něj se pozná, zda se e-mail mění.
  const [savedEmail, setSavedEmail] = useState(initialData.email);

  const isEmailChanged = normalizeEmail(form.email) !== savedEmail;

  const [isPending, startTransition] = useTransition();

  const [feedback, setFeedback] = useState<Feedback>(null);

  const updateField = <TKey extends keyof UpdateProfileInput>(
    key: TKey,
    value: UpdateProfileInput[TKey],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));

    setFeedback(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const firstName = form.firstName.trim();

    const lastName = form.lastName.trim();

    const email = normalizeEmail(form.email);

    const currentPassword = isEmailChanged ? form.currentPassword : undefined;

    if (!firstName || !lastName || !email) {
      setFeedback({ type: "error", message: "Vyplňte všechna povinná pole." });

      return;
    }

    startTransition(async () => {
      const result = await updateProfile({
        firstName,
        lastName,
        email,
        currentPassword,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });

        return;
      }

      setForm({ firstName, lastName, email, currentPassword: "" });

      setSavedEmail(email);

      setFeedback({ type: "success", message: "Profil byl úspěšně uložen." });
    });
  };

  return (
    <section>
      <div className="mb-3 px-1">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
          Osobní údaje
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
          <Field label="Jméno" htmlFor="firstName">
            <input
              id="firstName"
              value={form.firstName}
              onChange={(event) => updateField("firstName", event.target.value)}
              required
              maxLength={80}
              autoComplete="given-name"
              className="
                w-full
                bg-transparent
                font-bold
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
              "
              placeholder="Jméno"
            />
          </Field>

          <Field label="Příjmení" htmlFor="lastName">
            <input
              id="lastName"
              value={form.lastName}
              onChange={(event) => updateField("lastName", event.target.value)}
              required
              maxLength={80}
              autoComplete="family-name"
              className="
                w-full
                bg-transparent
                font-bold
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
              "
              placeholder="Příjmení"
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="E-mailová adresa" htmlFor="email">
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                required
                maxLength={254}
                autoComplete="email"
                className="
                  w-full
                  bg-transparent
                  font-bold
                  text-foreground
                  outline-none
                  placeholder:text-foreground-disabled
                "
                placeholder="uzivatel@example.cz"
              />
            </Field>
          </div>

          {isEmailChanged && (
            <div className="md:col-span-2">
              <Field
                label="Současné heslo (pro změnu e-mailu)"
                htmlFor="currentPassword"
              >
                <input
                  id="currentPassword"
                  type="password"
                  value={form.currentPassword}
                  onChange={(event) =>
                    updateField("currentPassword", event.target.value)
                  }
                  required
                  autoComplete="current-password"
                  className="
                    w-full
                    bg-transparent
                    font-bold
                    text-foreground
                    outline-none
                    placeholder:text-foreground-disabled
                  "
                />
              </Field>
            </div>
          )}
        </div>

        <div className="mt-6 flex min-h-12 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            aria-live="polite"
            className={cn(
              "flex min-h-6 items-center gap-2",
              "text-sm font-bold",

              feedback?.type === "success" && "text-success",

              feedback?.type === "error" && "text-danger",
            )}
          >
            {feedback?.type === "success" && (
              <CheckCircle2 size={17} aria-hidden />
            )}

            {feedback?.message}
          </div>

          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isPending}
            className="h-12 w-full sm:w-auto"
          >
            {isPending ? "Ukládám..." : "Uložit změny"}
          </Button>
        </div>
      </form>
    </section>
  );
}
