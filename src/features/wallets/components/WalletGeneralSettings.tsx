"use client";

import { useState, useTransition } from "react";

import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2 } from "lucide-react";

import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { Field } from "@/components/ui/Field";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import { deleteWallet, updateWallet } from "../actions";
import { MAX_WALLET_NAME_LENGTH } from "../validation";

interface WalletGeneralSettingsProps {
  walletId: string;
  initialName: string;
  initialColor: string;
}

/**
 * Název, barva a smazání peněženky v Nastavení peněženky
 * (dříve na samostatné stránce Peněženky, rozhodnutí 16).
 */
export default function WalletGeneralSettings({
  walletId,
  initialName,
  initialColor,
}: WalletGeneralSettingsProps) {
  const router = useRouter();

  const [saved, setSaved] = useState({
    name: initialName,
    color: initialColor,
  });

  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [isPending, startTransition] = useTransition();

  const trimmedName = name.trim();

  const isDirty = trimmedName !== saved.name || color !== saved.color;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!trimmedName) {
      setFeedback({ type: "error", message: "Zadejte název peněženky." });

      return;
    }

    startTransition(async () => {
      const result = await updateWallet(walletId, { name: trimmedName, color });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });

        return;
      }

      setSaved({ name: trimmedName, color });

      setFeedback({ type: "success", message: "Peněženka byla uložena." });
    });
  };

  const handleDelete = async (): Promise<ActionResult> => {
    const result = await deleteWallet(walletId);

    if (result.ok) {
      // Úvodní adresa otevře jinou peněženku, nebo úvod bez peněženky.
      router.push("/");
    }

    return result;
  };

  return (
    <section>
      <div className="flex min-h-15 items-center px-4 py-4">
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
          Obecné
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 rounded-l-3xl bg-surface px-4 py-6 md:px-6"
      >
        <Field label="Název peněženky" htmlFor="wallet-name">
          <input
            id="wallet-name"
            type="text"
            value={name}
            maxLength={MAX_WALLET_NAME_LENGTH}
            onChange={(event) => {
              setName(event.target.value);
              setFeedback(null);
            }}
            required
            className="w-full bg-transparent text-lg font-bold text-foreground outline-none placeholder:text-foreground-disabled"
          />
        </Field>

        <ColorPicker
          value={color}
          onChange={(nextColor) => {
            setColor(nextColor);
            setFeedback(null);
          }}
          disabled={isPending}
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p
            aria-live="polite"
            className={cn(
              "flex min-h-6 items-center gap-2 text-sm font-bold",
              feedback?.type === "success" && "text-success",
              feedback?.type === "error" && "text-danger",
            )}
          >
            {feedback?.type === "success" && (
              <CheckCircle2 size={17} aria-hidden />
            )}

            {feedback?.message}
          </p>

          <Button
            variant="primary"
            type="submit"
            disabled={isPending || !isDirty}
            className="w-full shrink-0 sm:w-auto"
          >
            {isPending ? "Ukládám..." : "Uložit změny"}
          </Button>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-foreground-muted">
            Smazáním peněženky se odstraní i všechny její transakce, rozpočty a
            další data.
          </p>

          <Button
            variant="danger"
            type="button"
            onClick={() => setIsDeleteOpen(true)}
            className="w-full shrink-0 gap-2 sm:w-auto"
          >
            <Trash2 size={17} aria-hidden="true" />
            Smazat peněženku
          </Button>
        </div>
      </form>

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Smazat peněženku?"
        confirmVariant="danger"
        confirmLabel="Trvale smazat peněženku"
        pendingLabel="Mažu peněženku..."
        description={
          <>
            Peněženka{" "}
            <strong className="font-black text-foreground">{saved.name}</strong>{" "}
            bude odstraněna společně s transakcemi, kategoriemi, rozpočty,
            štítky a dalšími souvisejícími daty.{" "}
            <strong className="text-foreground">
              Tuto akci nelze vrátit zpět.
            </strong>
          </>
        }
      />
    </section>
  );
}
