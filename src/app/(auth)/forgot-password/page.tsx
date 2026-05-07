// src/app/(auth)/forgot-password/page.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { requestPasswordReset } from "@/features/auth/actions/auth.actions";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const res = await requestPasswordReset(formData);

    if (res?.error) setMessage({ type: "error", text: res.error });
    if (res?.success) setMessage({ type: "success", text: res.success });
    
    setIsLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <div className="w-full max-w-md space-y-10 rounded-2xl bg-surface p-8 shadow-2xl">
        <div className="text-center">
          <h2 className="text-3xl font-black text-foreground">Zapomenuté heslo</h2>
          <p className="mt-2 font-medium text-foreground-muted">
            Zadejte svůj e-mail a my vám zašleme odkaz pro vytvoření nového hesla.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {message && (
            <div className={`text-sm font-bold text-center ${message.type === "error" ? "text-red-500" : "text-green-500"}`}>
              {message.text}
            </div>
          )}

          <Field label="E-mailová adresa" htmlFor="email">
            <input id="email" name="email" type="email" required className="bg-transparent font-bold outline-none w-full" />
          </Field>
          
          <Button
            variant="primary"
            type="submit"
            disabled={isLoading}
            className="h-16 w-full text-lg shadow-xl shadow-accent/20 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? "Odesílám..." : "Odeslat odkaz"}
          </Button>
        </form>

        <p className="text-center text-sm font-bold text-foreground-muted">
          Vzpomněli jste si?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Zpět na přihlášení
          </Link>
        </p>
      </div>
    </div>
  );
}