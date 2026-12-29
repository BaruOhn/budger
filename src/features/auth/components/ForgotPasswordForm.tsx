"use client";

import { useState, type SubmitEvent } from "react";

import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { useServerAction } from "@/components/ui/use-server-action";

import { requestPasswordReset } from "../actions";

/**
 * Vykreslí formulář, který pošle odkaz pro obnovu hesla na zadaný e-mail.
 */
export default function ForgotPasswordForm() {
  const { run, isPending, error } = useServerAction();
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccess(null);
    const formData = new FormData(event.currentTarget);

    void run(() => requestPasswordReset(formData), { onSuccess: setSuccess });
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {error && <InlineAlert tone="danger">{error}</InlineAlert>}
      {success && <InlineAlert tone="success">{success}</InlineAlert>}

      <Field label="E-mailová adresa" htmlFor="email">
        <TextInput name="email" type="email" autoComplete="email" required />
      </Field>

      <Button variant="primary" size="xl" type="submit" disabled={isPending}>
        {isPending ? "Odesílám…" : "Odeslat odkaz"}
      </Button>
    </form>
  );
}
