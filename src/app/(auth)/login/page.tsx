// src/app/(auth)/login/page.tsx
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
        setError("E-mail nebo heslo nesedí. Zkus to ještě jednou.");
        setIsLoading(false);
        return;
      }

      router.push("/penezenky");
      router.refresh();
      return;
    }

    const result = await registerUser(formData);

    if (result?.error) {
      setError(result.error);
      setIsLoading(false);
      return;
    }

    if (result?.success) {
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
      return;
    }

    setIsLoading(false);
  };

  return (
    <main className="relative h-dvh overflow-hidden bg-background">
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 size-100 rounded-full bg-primary-subtle blur-3xl" />

        <div className="absolute -bottom-48 right-[-8%] size-140 rounded-full bg-accent-subtle opacity-70 blur-3xl" />

        <div className="absolute left-[48%] top-[12%] size-24 rounded-full bg-warning-subtle blur-2xl" />
      </div>

      {/* Welcome content */}
      <div
        aria-hidden={authMode !== null}
        className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col px-6 md:px-10"
      >
        <header className="flex h-20 shrink-0 items-center md:h-24">
          <Brand />
        </header>

        <div className="grid min-h-0 flex-1 items-center gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(440px,1.05fr)] lg:gap-12">
          <HeroCopy
            onRegister={() => openAuth("register")}
            onLogin={() => openAuth("login")}
          />

          <div className="relative hidden h-full min-h-140 lg:block">
            <MascotScene />
          </div>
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
