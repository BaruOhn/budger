"use client";

import React, { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";

import { resetPassword } from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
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
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Nové heslo
          </h1>

          <p className="mt-2 font-medium text-foreground-muted">
            Zadej své nové silné heslo.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="key" value={linkKey} />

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

          <Field label="Nové heslo" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN_LENGTH}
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
            disabled={isLoading || message?.type === "success"}
            className="h-16 text-lg"
          >
            {isLoading
              ? "Ukládám..."
              : message?.type === "success"
                ? "Heslo změněno"
                : "Změnit heslo"}
          </Button>
        </form>

        <p className="text-center text-sm font-bold text-foreground-muted">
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
