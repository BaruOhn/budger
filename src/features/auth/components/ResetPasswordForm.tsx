"use client";

import React, { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";

import { resetPassword } from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type FeedbackMessage = { type: "error" | "success"; text: string };

export default function ResetPasswordForm({
  id,
  linkKey,
}: {
  id: string;
  linkKey: string;
}) {
  const [message, setMessage] = useState<FeedbackMessage | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);

    const result = await resetPassword(formData);

    setIsLoading(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });

      return;
    }

    setMessage({ type: "success", text: result.data });

    setTimeout(() => {
      router.push("/login");
    }, 3000);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
      <Card padding="none" className="w-full max-w-md space-y-10 p-6 md:p-8">
        <div className="text-center">
          <h1 className={cn(TEXT.title, "text-foreground")}>Nové heslo</h1>

          <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
            Zadej své nové silné heslo.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="key" value={linkKey} />

          {message && (
            <InlineAlert tone={message.type === "error" ? "danger" : "success"}>
              {message.text}
            </InlineAlert>
          )}

          <Field label="Nové heslo" htmlFor="password">
            <TextInput
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN_LENGTH}
            />
          </Field>

          <Button
            variant="primary"
            size="xl"
            type="submit"
            disabled={isLoading || message?.type === "success"}
          >
            {isLoading
              ? "Ukládám..."
              : message?.type === "success"
                ? "Heslo změněno"
                : "Změnit heslo"}
          </Button>
        </form>

        <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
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
