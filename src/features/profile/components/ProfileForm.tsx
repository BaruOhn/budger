"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import SectionHeading from "@/components/ui/SectionHeading";
import { TEXT } from "@/components/ui/typography";
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  normalizeEmail,
} from "@/features/auth/validation";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { cn } from "@/lib/utils";

import { updateProfile } from "../actions";
import type { UpdateProfileInput, UserProfileData } from "../types";

type Feedback =
  | { type: "success"; message: string }
  | { type: "error"; message: string }
  | null;

export default function ProfileForm({
  initialData,
  cardEdge = "bleed",
}: {
  initialData: UserProfileData;
  // Okraj karty podle stránky (viz `ProfileClientPage`).
  cardEdge?: "full" | "bleed";
}) {
  const [form, setForm] = useState<UpdateProfileInput>({
    firstName: initialData.firstName,
    lastName: initialData.lastName,
    email: initialData.email,
    currentPassword: "",
  });

  /*
   * Změnu e-mailu poznáme podle naposledy uloženého, ne původního
   * e-mailu, aby po uložení přestalo být heslo potřeba.
   */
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

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = normalizeEmail(form.email);
    const currentPassword = isEmailChanged ? form.currentPassword : undefined;

    if (!email) {
      setFeedback({ type: "error", message: "Vyplň e-mailovou adresu." });
      return;
    }

    startTransition(async () => {
      try {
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
        setFeedback({ type: "success", message: "Profil je uložený." });
      } catch {
        setFeedback({ type: "error", message: CONNECTION_ERROR_MESSAGE });
      }
    });
  };

  return (
    <section>
      <SectionHeading title="Osobní údaje" className="mb-0 min-h-15 py-4" />

      <Card
        as="form"
        edge={cardEdge}
        onSubmit={handleSubmit}
        className="@container"
      >
        <div className="grid gap-5 @xl:grid-cols-2">
          <Field label="Jméno (volitelné)" htmlFor="firstName">
            <TextInput
              value={form.firstName}
              onChange={(event) => updateField("firstName", event.target.value)}
              maxLength={NAME_MAX_LENGTH}
              autoComplete="given-name"
              placeholder="Jméno"
            />
          </Field>

          <Field label="Příjmení (volitelné)" htmlFor="lastName">
            <TextInput
              value={form.lastName}
              onChange={(event) => updateField("lastName", event.target.value)}
              maxLength={NAME_MAX_LENGTH}
              autoComplete="family-name"
              placeholder="Příjmení"
            />
          </Field>

          <div className="@xl:col-span-2">
            <Field label="E-mailová adresa" htmlFor="email">
              <TextInput
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                required
                maxLength={EMAIL_MAX_LENGTH}
                autoComplete="email"
                placeholder="uzivatel@example.cz"
              />
            </Field>
          </div>

          {isEmailChanged && (
            <div className="@xl:col-span-2">
              <Field
                label="Současné heslo (pro změnu e-mailu)"
                htmlFor="currentPassword"
              >
                <TextInput
                  type="password"
                  value={form.currentPassword}
                  onChange={(event) =>
                    updateField("currentPassword", event.target.value)
                  }
                  required
                  autoComplete="current-password"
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
              TEXT.strong,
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
            {isPending ? "Ukládám…" : "Uložit změny"}
          </Button>
        </div>
      </Card>
    </section>
  );
}
