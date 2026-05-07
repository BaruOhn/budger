"use client";

import React, { useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { resetPassword } from "@/features/auth/actions/auth.actions";

export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  
  // Rozbalení Promise pomocí React.use() (Next.js 15+ specifikum)
  const resolvedParams = use(searchParams);
  const token = resolvedParams.token;

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-8">
        <div className="text-center text-red-500 font-bold">Chybí resetovací token.</div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const res = await resetPassword(formData, token);

    if (res?.error) {
      setMessage({ type: "error", text: res.error });
      setIsLoading(false);
    } else if (res?.success) {
      setMessage({ type: "success", text: res.success });
      // Krátká pauza pro přečtení zprávy, pak přesměrování
      setTimeout(() => router.push("/login"), 3000);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <div className="w-full max-w-md space-y-10 rounded-2xl bg-surface p-8 shadow-2xl">
        <div className="text-center">
          <h2 className="text-3xl font-black text-foreground">Nové heslo</h2>
          <p className="mt-2 font-medium text-foreground-muted">
            Zadejte své nové silné heslo.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {message && (
            <div className={`text-sm font-bold text-center ${message.type === "error" ? "text-red-500" : "text-green-500"}`}>
              {message.text}
            </div>
          )}

          <Field label="Nové heslo" htmlFor="password">
            <input id="password" name="password" type="password" required minLength={6} className="bg-transparent font-bold outline-none w-full" />
          </Field>
          
          <Button
            variant="primary"
            type="submit"
            disabled={isLoading || message?.type === "success"}
            className="h-16 w-full text-lg shadow-xl shadow-accent/20 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? "Ukládám..." : "Změnit heslo"}
          </Button>
        </form>

        <p className="text-center text-sm font-bold text-foreground-muted">
          <Link href="/login" className="text-accent hover:underline">
            Zpět na přihlášení
          </Link>
        </p>
      </div>
    </div>
  );
}