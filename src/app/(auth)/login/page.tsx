"use client";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import { registerUser } from "@/features/auth/actions";
import HeroCopy from "@/features/auth/components/HeroCopy";
import AuthModal from "@/features/auth/components/AuthModal";
import FinanceTexture from "@/components/ui/FinanceTexture";
import Brand from "@/components/ui/Brand";
import { parseReturnPath, RETURN_PATH_PARAM } from "@/lib/return-path";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | null;

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  /*
   * Z odkazu pozvánky do peněženky (NEW-8 S3) se po přihlášení nebo
   * registraci vrátí na pozvánku; jiná adresa se zahodí (open redirect).
   */
  const returnPath = parseReturnPath(use(searchParams)[RETURN_PATH_PARAM]);

  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const isLogin = authMode === "login";

  const openAuth = (mode: Exclude<AuthMode, null>) => {
    setAuthMode(mode);
    setError(null);
  };

  const closeAuth = () => {
    if (isLoading) return;

    setAuthMode(null);
    setError(null);
  };

  const handleModeChange = () => {
    setAuthMode(isLogin ? "register" : "login");
    setError(null);
  };

  const handleAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!authMode) return;

    setIsLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (isLogin) {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(
          result.code === "rate_limited"
            ? "Příliš mnoho pokusů o přihlášení. Zkus to znovu za chvíli."
            : "E-mail nebo heslo nesedí. Zkus to ještě jednou.",
        );
        setIsLoading(false);
        return;
      }

      router.push(returnPath ?? "/");
      router.refresh();
      return;
    }

    const result = await registerUser(formData);

    if (!result.ok) {
      setError(result.error);
      setIsLoading(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (signInResult?.error) {
      setError(
        "Účet je vytvořený, ale přihlášení se nepovedlo. Zkus se přihlásit.",
      );
      setAuthMode("login");
      setIsLoading(false);
      return;
    }

    router.push(returnPath ?? "/");
    router.refresh();
  };

  return (
    /*
     * Úvodní stránka: obsah uprostřed (Budger vykukuje zpoza nadpisu,
     * pod ním popis a tlačítka). Na pozadí textura z ikonek financí
     * v barvách palety, která za textem mizí (barevné záře v rozích
     * zrušeny po kontrole uživatelky).
     *
     * min-h-dvh místo h-dvh: na nízkých displejích se stránka posune
     * a obsah se neusekne. isolate drží vrstvy -z-10 uvnitř sekce,
     * overflow-hidden ořízne, co přesahuje okraj.
     */
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <FinanceTexture />

      {/* Obsah */}
      <div
        aria-hidden={authMode !== null}
        className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 md:px-10"
      >
        {/*
         * Hlavička leží nad obsahem (absolute), takže obsah se umisťuje
         * vůči celé výšce obrazovky, ne jen pod hlavičkou – jinak by byl
         * nadpis pod středem.
         */}
        <header className="absolute inset-x-6 top-0 flex h-20 items-center md:inset-x-10 md:h-24">
          <Brand />
        </header>

        {/*
         * Obsah nad středem: volné místo se dělí mezi mezeru nahoře
         * a dole v poměru 1 : 1,6, takže větší část nadpisu leží nad
         * středovou linkou. Horní mezera je nejméně výška hlavičky, aby
         * se obsah s ní nepřekryl. Stránka se tím nezvětší – všechny
         * svislé rozměry jsou v svh a vejde se na výšku obrazovky.
         */}
        <div aria-hidden="true" className="min-h-20 flex-[1] md:min-h-24" />

        <div className="flex justify-center">
          <HeroCopy
            onRegister={() => openAuth("register")}
            onLogin={() => openAuth("login")}
          />
        </div>

        {returnPath && (
          <p
            className={cn(
              TEXT.text,
              "mx-auto mt-6 max-w-md rounded-surface bg-info-subtle px-5 py-3 text-center text-info",
            )}
          >
            Máš pozvánku do sdílené peněženky. Přihlas se, nebo si vytvoř účet –
            pak ji přijmeš.
          </p>
        )}

        <div aria-hidden="true" className="min-h-6 flex-[1.6]" />
      </div>

      {/* Full viewport modal */}
      {authMode && (
        <AuthModal
          mode={authMode}
          error={error}
          isLoading={isLoading}
          onSubmit={handleAuth}
          onClose={closeAuth}
          onModeChange={handleModeChange}
        />
      )}
    </main>
  );
}
