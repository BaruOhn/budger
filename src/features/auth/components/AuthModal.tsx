"use client";

import { useId } from "react";

import Link from "next/link";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import {
  NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/features/auth/validation";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Přihlášení a registrace (MOD1d) ve společném okně `Modal` – stejná
 * hlavička, zavírání (Escape, klik mimo, křížek), zachycení fokusu
 * a mobilní podoba jako ostatní okna. Dřív mělo vlastní překryv.
 *
 * Registrace má volitelné Jméno a Příjmení; bez nich aplikace místo
 * jména zobrazuje e-mail.
 */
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

  const formId = useId();

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="md"
      fitContent
      // Nadpis říká přímo, co okno dělá – stejně jako tlačítko, které ho otevřelo.
      title={isLogin ? "Přihlásit se" : "Vytvořit účet"}
      closeOnEscape={!isLoading}
      closeOnBackdrop={!isLoading}
      closeButtonDisabled={isLoading}
      closeButtonLabel="Zavřít"
      footer={
        <div className="space-y-4">
          <Button type="submit" form={formId} variant="primary" size="xl">
            {isLoading
              ? isLogin
                ? "Přihlašuji..."
                : "Vytvářím účet..."
              : isLogin
                ? "Přihlásit se"
                : "Vytvořit účet"}
          </Button>

          <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
            {isLogin ? "Ještě nemáš účet?" : "Už máš účet?"}{" "}
            <button
              type="button"
              onClick={onModeChange}
              disabled={isLoading}
              className="text-primary transition-colors hover:text-primary-hover hover:underline disabled:pointer-events-none disabled:opacity-50"
            >
              {isLogin ? "Vytvoř si ho" : "Přihlas se"}
            </button>
          </p>
        </div>
      }
    >
      {/* E-mail a heslo zůstanou vyplněné i po přepnutí režimu. */}
      <form id={formId} className="flex flex-col gap-6" onSubmit={onSubmit}>
        {error && <InlineAlert tone="danger">{error}</InlineAlert>}

        {!isLogin && (
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Jméno (volitelné)" htmlFor="firstName">
              <TextInput
                name="firstName"
                autoComplete="given-name"
                maxLength={NAME_MAX_LENGTH}
              />
            </Field>

            <Field label="Příjmení (volitelné)" htmlFor="lastName">
              <TextInput
                name="lastName"
                autoComplete="family-name"
                maxLength={NAME_MAX_LENGTH}
              />
            </Field>
          </div>
        )}

        <Field label="E-mailová adresa" htmlFor="email">
          <TextInput
            name="email"
            type="email"
            autoComplete="email"
            // Při přihlášení začíná uživatel e-mailem.
            data-autofocus={isLogin || undefined}
            required
          />
        </Field>

        <Field label="Heslo" htmlFor="password">
          <TextInput
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            // Při přihlášení délku nehlídáme, starší účty mohou mít kratší heslo.
            minLength={isLogin ? undefined : PASSWORD_MIN_LENGTH}
          />
        </Field>

        {isLogin && (
          <div className="-mt-2 flex justify-end">
            <Link
              href="/forgot-password"
              className={cn(
                TEXT.strong,
                "text-primary transition-colors hover:text-primary-hover hover:underline",
              )}
            >
              Nepamatuješ si heslo?
            </Link>
          </div>
        )}
      </form>
    </Modal>
  );
}
