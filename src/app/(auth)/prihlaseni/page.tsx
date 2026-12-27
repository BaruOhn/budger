"use client";

import { use, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import Brand from "@/components/ui/Brand";
import FinanceTexture from "@/components/ui/FinanceTexture";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { registerUser } from "@/features/auth/actions";
import AuthModal from "@/features/auth/components/AuthModal";
import HeroCopy from "@/features/auth/components/HeroCopy";
import type { ActionResult } from "@/lib/action-result";
import { parseReturnPath, RETURN_PATH_PARAM } from "@/lib/return-path";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | null;

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  /*
   * Z odkazu pozvánky se po přihlášení vrátíme na pozvánku. Jinou adresu
   * zahodíme, aby přihlašovací stránka nepřesměrovala na cizí web.
   */
  const returnPath = parseReturnPath(use(searchParams)[RETURN_PATH_PARAM]);
  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const { run, isPending: isLoading, error, setError } = useServerAction();
  const router = useRouter();
  const isLogin = authMode === "login";

  const openAuth = (mode: Exclude<AuthMode, null>) => {
    setAuthMode(mode);
    setError(null);
  };

  const closeAuth = () => {
    if (isLoading) {
      return;
    }

    setAuthMode(null);
    setError(null);
  };

  const handleModeChange = () => {
    setAuthMode(isLogin ? "register" : "login");
    setError(null);
  };

  // Přihlášení přes Auth.js převedeme na stejný výsledek jako server action.
  const signInWithForm = async (formData: FormData): Promise<ActionResult> => {
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });

    if (!result?.error) {
      return { ok: true, data: undefined };
    }

    if (!isLogin) {
      setAuthMode("login");

      return {
        ok: false,
        error:
          "Účet je vytvořený, ale přihlášení se nepovedlo. Zkus se přihlásit.",
      };
    }

    return {
      ok: false,
      error:
        result.code === "rate_limited"
          ? "Příliš mnoho pokusů o přihlášení. Zkus to znovu za chvíli."
          : "E-mail nebo heslo nesedí. Zkus to ještě jednou.",
    };
  };

  const handleAuth = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!authMode || isLoading) {
      return;
    }

    const formData = new FormData(event.currentTarget);

    void run(
      async () => {
        if (!isLogin) {
          const registered = await registerUser(formData);

          if (!registered.ok) {
            return registered;
          }
        }

        // Nový účet rovnou přihlásíme, aby uživatel nemusel nic vyplňovat znovu.
        return signInWithForm(formData);
      },
      {
        // Načítání necháme běžet, dokud se neotevře aplikace.
        onSuccess: () => {
          router.push(returnPath ?? "/");
          router.refresh();
        },
      },
    );
  };

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <FinanceTexture />

      <div
        aria-hidden={authMode !== null}
        className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 md:px-10"
      >
        {/*
         * Hlavička leží přes obsah, aby se obsah centroval
         * podle celé výšky obrazovky, ne jen podle místa pod hlavičkou.
         */}
        <header className="absolute inset-x-6 top-0 flex h-20 items-center md:inset-x-10 md:h-24">
          <Brand />
        </header>

        {/*
         * Volné místo dělíme nahoře a dole v poměru 1 : 1,6, aby obsah
         * ležel v optickém středu.
         */}
        <div aria-hidden="true" className="min-h-20 flex-1 md:min-h-24" />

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
