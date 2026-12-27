"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import StandalonePage from "@/components/ui/StandalonePage";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { requestPasswordReset } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const { run, isPending, error } = useServerAction();
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccess(null);
    const formData = new FormData(event.currentTarget);

    void run(() => requestPasswordReset(formData), { onSuccess: setSuccess });
  };

  return (
    <StandalonePage>
      <Card padding="spacious" className="w-full max-w-md space-y-10">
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
          {error && <InlineAlert tone="danger">{error}</InlineAlert>}
          {success && <InlineAlert tone="success">{success}</InlineAlert>}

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
            disabled={isPending}
          >
            {isPending ? "Odesílám…" : "Odeslat odkaz"}
          </Button>
        </form>

        <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
          Heslo si pamatuješ?{" "}
          <Link
            href="/prihlaseni"
            className="text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Zpět na přihlášení
          </Link>
        </p>
      </Card>
    </StandalonePage>
  );
}
