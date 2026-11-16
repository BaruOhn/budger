"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import { registerUser } from "@/features/auth/actions";
import HeroCopy from "@/features/auth/components/HeroCopy";
import AuthModal from "@/features/auth/components/AuthModal";
import MascotScene from "@/features/auth/components/MascotScene";
import Brand from "@/components/ui/Brand";

type AuthMode = "login" | "register" | null;

export default function LoginPage() {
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

      router.push("/penezenky");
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

    router.push("/penezenky");
    router.refresh();
  };

  return (
    /*
     * Hero sekce podle předloh (bohnoutkova.com, hollowine):
     * pozadí se zářemi a dvousloupcová mřížka (na mobilu maskot nad
     * textem).
     *
     * min-h-dvh místo h-dvh: na nízkých displejích se stránka posune
     * a obsah se neusekne. isolate drží vrstvy -z-10 uvnitř sekce.
     */
    <main className="relative isolate flex min-h-dvh flex-col overflow-x-hidden bg-background">
      {/* Pozadí: dvě velké záře v barvách značky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-48 -top-64 size-176 rounded-full bg-primary-subtle blur-3xl" />

        <div className="absolute -right-40 top-[12%] size-140 rounded-full bg-secondary-subtle blur-3xl" />
      </div>

      {/* Obsah */}
      <div
        aria-hidden={authMode !== null}
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 md:px-10"
      >
        <header className="flex h-20 shrink-0 items-center md:h-24">
          <Brand />
        </header>

        <div className="grid flex-1 content-center items-center gap-[clamp(1.5rem,6svh,3.5rem)] pb-20 md:pb-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <HeroCopy
            onRegister={() => openAuth("register")}
            onLogin={() => openAuth("login")}
          />

          <MascotScene />
        </div>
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
