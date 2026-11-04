import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function AuthModal({
  mode,
  error,
  isLoading,
  onSubmit,
  onClose,
  onModeChange,
}: {
  mode: "login" | "register";
  error: string | null;
  isLoading: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  onModeChange: () => void;
}) {
  const isLogin = mode === "login";

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLoading, onClose]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Zavřít"
        onClick={onClose}
        className="auth-backdrop-enter absolute inset-0 cursor-default bg-overlay backdrop-blur-[3px]"
      />

      {/* Modal card */}
      <div className="auth-modal-enter relative z-10 w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-[0_32px_90px_rgb(0_0_0/0.28)] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          aria-label="Zavřít"
          className="absolute right-5 top-5 flex size-9 items-center justify-center rounded-3xl text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        >
          <X size={18} />
        </button>

        <h2
          id="auth-title"
          className="text-3xl font-black tracking-tight text-foreground"
        >
          {isLogin ? "Vítej zpátky." : "Pojďme na to."}
        </h2>

        <p className="mt-2 font-medium leading-relaxed text-foreground-muted">
          {isLogin
            ? "Přihlas se a mrkni, co se ve tvých financích změnilo."
            : "Vytvoř si účet a Budger tě provede prvními kroky."}
        </p>

        <form className="mt-8 space-y-6" onSubmit={onSubmit}>
          {error && (
            <div
              role="alert"
              className="rounded-3xl bg-danger-subtle px-4 py-3 text-center text-sm font-bold text-danger"
            >
              {error}
            </div>
          )}

          <Field label="E-mailová adresa" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              className="w-full bg-transparent font-bold text-foreground outline-none placeholder:text-foreground-disabled"
            />
          </Field>

          <Field label="Heslo" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              // Při přihlášení délku nehlídáme, starší účty mohou mít kratší heslo.
              minLength={isLogin ? undefined : PASSWORD_MIN_LENGTH}
              className="w-full bg-transparent font-bold text-foreground outline-none placeholder:text-foreground-disabled"
            />
          </Field>

          {isLogin && (
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-sm font-bold text-primary transition-colors hover:text-primary-hover hover:underline"
              >
                Nepamatuješ si heslo?
              </Link>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isLoading}
            className="h-16 w-full text-lg"
          >
            {isLoading
              ? isLogin
                ? "Přihlašuji..."
                : "Vytvářím účet..."
              : isLogin
                ? "Přihlásit se"
                : "Vytvořit účet"}
          </Button>
        </form>

        <p className="mt-7 text-center text-sm font-bold text-foreground-muted">
          {isLogin ? "Jsi tu poprvé?" : "Už účet máš?"}{" "}
          <button
            type="button"
            onClick={onModeChange}
            disabled={isLoading}
            className="text-primary transition-colors hover:text-primary-hover hover:underline disabled:pointer-events-none disabled:opacity-50"
          >
            {isLogin ? "Vytvoř si účet" : "Přihlas se"}
          </button>
        </p>
      </div>
    </section>
  );
}
