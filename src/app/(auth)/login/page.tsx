// src/app/(auth)/login/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { signIn } from "next-auth/react";
import { registerUser } from "@/features/auth/actions/auth.actions";
import Link from "next/link";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (isLogin) {
      // PŘIHLÁŠENÍ
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Špatný e-mail nebo heslo.");
      } else {
        router.push("/penezenky");
        router.refresh();
      }
    } else {
      // REGISTRACE
      const res = await registerUser(formData);
      if (res?.error) {
        setError(res.error);
      } else if (res?.success) {
        await signIn("credentials", { email, password, redirect: false });
        router.push("/penezenky");
        router.refresh();
      }
    }
    setIsLoading(false);
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* LEVÁ STRANA: Branding */}
      <div className="hidden w-1/2 flex-col justify-between bg-surface p-12 lg:flex">
        <div className="flex items-center gap-2 text-foreground">
          <Sparkles size={32} className="text-accent" />
          <span className="text-2xl font-bold tracking-tighter">Budger.</span>
        </div>

        <div className="space-y-6 text-foreground">
          <h1 className="text-6xl font-black leading-tight">
            Začněte rozumět<br />svým penězům.
          </h1>
          <p className="max-w-md text-lg font-medium text-foreground">
            Budger vám pomůže mít přehled o penězích, budovat lepší finanční návyky a posouvat se k cílům krok za krokem. Jednoduše, přehledně a s chytrým průvodcem po boku.
          </p>
        </div>
        <div className="text-white/50 text-sm font-bold uppercase tracking-widest">© 2026 Barbora Ohnoutková</div>
      </div>

      {/* PRAVÁ STRANA: Formulář */}
      <div className="flex w-full items-center justify-center p-8 lg:w-1/2">
        <div className="w-full max-w-md space-y-10">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-black text-foreground">
              {isLogin ? "Vítejte zpět" : "Začněte s Budgerem"}
            </h2>
            <p className="font-medium text-foreground-muted">
              {isLogin
                ? "Pokračujte tam, kde jste se svými financemi skončili."
                : "Vytvořte si účet a proměňte správu peněz v jednoduchý návyk."}
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleAuth}>
            {error && <div className="text-red-500 text-sm font-bold text-center">{error}</div>}

            <Field label="E-mailová adresa" htmlFor="email">
              <input id="email" name="email" type="email" required className="bg-transparent font-bold outline-none w-full" />
            </Field>
            <Field label="Heslo" htmlFor="password">
              <input id="password" name="password" type="password" required minLength={6} className="bg-transparent font-bold outline-none w-full" />
            </Field>

            {/* Přidaný odkaz na zapomenuté heslo, který se zobrazí pouze při loginu */}
            {isLogin && (
              <div className="flex justify-end mt-1">
                <Link href="/forgot-password" className="text-sm font-bold text-accent hover:underline">
                  Zapomněli jste heslo?
                </Link>
              </div>
            )}

            <Button
              variant="primary"
              type="submit"
              disabled={isLoading}
              className="h-16 w-full text-lg shadow-xl shadow-accent/20 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? "Zpracovávám..." : (isLogin ? "Přihlásit se" : "Zaregistrovat se")}
            </Button>
          </form>

          <p className="text-center text-sm font-bold text-foreground-muted">
            {isLogin ? "Nemáte ještě účet?" : "Již máte účet?"}{" "}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(null); }}
              className="text-accent hover:underline"
            >
              {isLogin ? "Zaregistrujte se" : "Přihlaste se"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}