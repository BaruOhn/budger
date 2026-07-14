"use client";

import React, {
  use,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { resetPassword } from "@/features/auth/actions/auth.actions";
import { cn } from "@/lib/utils";

type FeedbackMessage = {
  type: "error" | "success";
  text: string;
};

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string;
  }>;
}) {
  const [message, setMessage] =
    useState<FeedbackMessage | null>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const router = useRouter();

  const resolvedParams = use(searchParams);
  const token = resolvedParams.token;

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(
      event.currentTarget,
    );

    const result = await resetPassword(
      formData,
      token!,
    );

    if (result?.error) {
      setMessage({
        type: "error",
        text: result.error,
      });

      setIsLoading(false);

      return;
    }

    if (result?.success) {
      setMessage({
        type: "success",
        text: result.success,
      });

      setIsLoading(false);

      setTimeout(() => {
        router.push("/login");
      }, 3000);
    }
  };

  if (!token) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
        <div className="w-full max-w-md rounded-3xl bg-surface p-8 text-center">
          <div className="rounded-3xl bg-danger-subtle px-4 py-4 font-bold text-danger">
            Chybí resetovací token.
          </div>

          <Link
            href="/forgot-password"
            className="mt-6 inline-block text-sm font-bold text-primary hover:text-primary-hover hover:underline"
          >
            Požádat o nový odkaz
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
      <section className="w-full max-w-md space-y-10 rounded-3xl bg-surface p-6 md:p-8">
        <div className="text-center">
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Nové heslo
          </h1>

          <p className="mt-2 font-medium text-foreground-muted">
            Zadejte své nové silné heslo.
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
            label="Nové heslo"
            htmlFor="password"
          >
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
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
            disabled={
              isLoading ||
              message?.type === "success"
            }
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
      </section>
    </main>
  );
}