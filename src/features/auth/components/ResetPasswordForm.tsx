"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { useServerAction } from "@/components/ui/use-server-action";

import { resetPassword } from "../actions";
import { PASSWORD_MIN_LENGTH } from "../validation";

// Po úspěchu necháme hlášku chvíli přečíst, než přejdeme na přihlášení.
const REDIRECT_DELAY_MS = 3000;

/**
 * Vykreslí formulář nového hesla k platnému odkazu z e-mailu a po změně
 * hesla přejde na přihlášení.
 */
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
  const isDone = success !== null;

  // Odchod ze stránky odpočet zruší, jinak by uživatele vrátil na přihlášení.
  useEffect(() => {
    if (!isDone) {
      return;
    }

    const timer = setTimeout(
      () => router.push("/prihlaseni"),
      REDIRECT_DELAY_MS,
    );

    return () => clearTimeout(timer);
  }, [isDone, router]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    void run(() => resetPassword(formData), { onSuccess: setSuccess });
  };

  return (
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
        disabled={isPending || isDone}
      >
        {isPending ? "Ukládám…" : isDone ? "Heslo změněno" : "Změnit heslo"}
      </Button>
    </form>
  );
}
