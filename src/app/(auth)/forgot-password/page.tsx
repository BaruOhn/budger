"use client";

import React, { useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";

import { requestPasswordReset } from "@/features/auth/actions";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type FeedbackMessage = { type: "error" | "success"; text: string };

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<FeedbackMessage | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);

    const result = await requestPasswordReset(formData);

    setMessage(
      result.ok
        ? { type: "success", text: result.data }
        : { type: "error", text: result.error },
    );

    setIsLoading(false);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
      <Card padding="none" className="w-full max-w-md space-y-10 p-6 md:p-8">
        <div className="text-center">
          <h1 className={cn(TEXT.title, "text-foreground")}>
            Zapomenuté heslo
          </h1>

          <p
            className={cn(
              TEXT.text,
              "mt-2 leading-relaxed text-foreground-muted",
            )}
          >
            Zadej svůj e-mail a my ti pošleme odkaz pro vytvoření nového hesla.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {message && (
            <InlineAlert tone={message.type === "error" ? "danger" : "success"}>
              {message.text}
            </InlineAlert>
          )}

          <Field label="E-mailová adresa" htmlFor="email">
            <TextInput
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </Field>

          <Button
            variant="primary"
            size="xl"
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? "Odesílám..." : "Odeslat odkaz"}
          </Button>
        </form>

        <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
          Heslo si pamatuješ?{" "}
          <Link
            href="/login"
            className="text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Zpět na přihlášení
          </Link>
        </p>
      </Card>
    </main>
  );
}
