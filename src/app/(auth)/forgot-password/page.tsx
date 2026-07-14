// src/app/(auth)/forgot-password/page.tsx

"use client";

import React, { useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { requestPasswordReset } from "@/features/auth/actions/auth.actions";
import { cn } from "@/lib/utils";

type FeedbackMessage = {
  type: "error" | "success";
  text: string;
};

export default function ForgotPasswordPage() {
  const [message, setMessage] =
    useState<FeedbackMessage | null>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(
      event.currentTarget,
    );

    const result =
      await requestPasswordReset(formData);

    if (result?.error) {
      setMessage({
        type: "error",
        text: result.error,
      });
    }

    if (result?.success) {
      setMessage({
        type: "success",
        text: result.success,
      });
    }

    setIsLoading(false);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
      <section
        className={cn(
          "w-full max-w-md space-y-10",
          "rounded-3xl",
          "bg-surface p-6 md:p-8",
        )}
      >
        <div className="text-center">
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Zapomenuté heslo
          </h1>

          <p className="mt-2 font-medium leading-relaxed text-foreground-muted">
            Zadejte svůj e-mail a my vám zašleme
            odkaz pro vytvoření nového hesla.
          </p>
        </div>

        <form
          className="space-y-6"
          onSubmit={handleSubmit}
        >
          {message && (
            <div
              role="status"
              className={cn(
                "rounded-3xl px-4 py-3",
                "text-center text-sm font-bold",
                message.type === "error"
                  ? "bg-danger-subtle text-danger"
                  : "bg-success-subtle text-success",
              )}
            >
              {message.text}
            </div>
          )}

          <Field
            label="E-mailová adresa"
            htmlFor="email"
          >
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={cn(
                "w-full bg-transparent",
                "font-bold text-foreground",
                "outline-none",
                "placeholder:text-foreground-disabled",
              )}
            />
          </Field>

          <Button
            variant="primary"
            size="lg"
            type="submit"
            disabled={isLoading}
            className="h-16 text-lg"
          >
            {isLoading
              ? "Odesílám..."
              : "Odeslat odkaz"}
          </Button>
        </form>

        <p className="text-center text-sm font-bold text-foreground-muted">
          Vzpomněli jste si?{" "}
          <Link
            href="/login"
            className="text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Zpět na přihlášení
          </Link>
        </p>
      </section>
    </main>
  );
}