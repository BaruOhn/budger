"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import StandalonePage from "@/components/ui/StandalonePage";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { resetPassword } from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { cn } from "@/lib/utils";

// Po úspěchu necháme hlášku chvíli přečíst, než přejdeme na přihlášení.
const REDIRECT_DELAY_MS = 3000;

export default function ResetPasswordForm({
  id,
  linkKey,
}: {
  id: string;
  linkKey: string;
}) {
  const { run, isPending, error } = useServerAction();
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    void run(() => resetPassword(formData), {
      onSuccess: (message) => {
        setSuccess(message);
        setTimeout(() => router.push("/prihlaseni"), REDIRECT_DELAY_MS);
      },
    });
  };

  return (
    <StandalonePage>
      <Card padding="spacious" className="w-full max-w-md space-y-10">
        <div className="text-center">
          <h1 className={cn(TEXT.title, "text-foreground")}>Nové heslo</h1>

          <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
            Zadej své nové silné heslo.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="key" value={linkKey} />

          {error && <InlineAlert tone="danger">{error}</InlineAlert>}
          {success && <InlineAlert tone="success">{success}</InlineAlert>}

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
            disabled={isPending || success !== null}
          >
            {isPending
              ? "Ukládám…"
              : success !== null
                ? "Heslo změněno"
                : "Změnit heslo"}
          </Button>
        </form>

        <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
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
