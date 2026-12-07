"use client";

import { useState, useTransition, type ReactNode } from "react";

import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2 } from "lucide-react";

import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import { ColorPicker } from "@/components/ui/ColorPicker";
import Card from "@/components/ui/Card";
import SectionHeading from "@/components/ui/SectionHeading";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import type { ActionResult } from "@/lib/action-result";
import { formatAmountInput, parseSignedAmountInput } from "@/lib/amount";
import { cn } from "@/lib/utils";

import { deleteWallet, updateWallet } from "../actions";
import {
  INVALID_OPENING_BALANCE_MESSAGE,
  MAX_WALLET_NAME_LENGTH,
  OPENING_BALANCE_DESCRIPTION,
} from "../validation";

interface WalletGeneralSettingsProps {
  walletId: string;
  initialName: string;
  initialColor: string;

  // Počáteční zůstatek v korunách (WAL-1).
  initialOpeningBalance: number;

  /*
   * Oddíly mezi údaji peněženky a jejím smazáním (nastavení Přehledu).
   * Smazání tak zůstane úplně dole, odděleně od běžných nastavení.
   */
  children?: ReactNode;
}

/**
 * Záložka Obecné v Nastavení peněženky: oddíl Peněženka (název, barva,
 * počáteční zůstatek, ukládá se tlačítkem), pod ním `children`
 * (nastavení Přehledu, ukládá se hned) a dole Smazání peněženky.
 * Dříve samostatná stránka Peněženky (rozhodnutí 16).
 */
export default function WalletGeneralSettings({
  walletId,
  initialName,
  initialColor,
  initialOpeningBalance,
  children,
}: WalletGeneralSettingsProps) {
  const router = useRouter();

  const [saved, setSaved] = useState({
    name: initialName,
    color: initialColor,
    openingBalance: initialOpeningBalance,
  });

  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);

  // Text pole; nula se ukáže jako prázdné pole se zástupným „0“.
  const [openingBalance, setOpeningBalance] = useState(() =>
    initialOpeningBalance === 0 ? "" : formatAmountInput(initialOpeningBalance),
  );

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [isPending, startTransition] = useTransition();

  const trimmedName = name.trim();

  // Prázdné pole je 0; neplatný text je null.
  const parsedOpeningBalance = openingBalance.trim()
    ? parseSignedAmountInput(openingBalance)
    : 0;

  const isDirty =
    trimmedName !== saved.name ||
    color !== saved.color ||
    parsedOpeningBalance !== saved.openingBalance;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!trimmedName) {
      setFeedback({ type: "error", message: "Zadej název peněženky." });

      return;
    }

    if (parsedOpeningBalance === null) {
      setFeedback({ type: "error", message: INVALID_OPENING_BALANCE_MESSAGE });

      return;
    }

    startTransition(async () => {
      const result = await updateWallet(walletId, {
        name: trimmedName,
        color,
        openingBalance: parsedOpeningBalance,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });

        return;
      }

      setSaved({
        name: trimmedName,
        color,
        openingBalance: parsedOpeningBalance,
      });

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
    <div className="flex flex-col gap-6">
      <section>
        <SectionHeading title="Peněženka" className="mb-0 min-h-15 py-4" />

        <Card
          as="form"
          edge="bleed"
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field label="Název peněženky" htmlFor="wallet-name">
            <TextInput
              type="text"
              value={name}
              maxLength={MAX_WALLET_NAME_LENGTH}
              onChange={(event) => {
                setName(event.target.value);
                setFeedback(null);
              }}
              required
              className="text-lg"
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

          <Field
            label="Počáteční zůstatek"
            htmlFor="wallet-opening-balance"
            description={OPENING_BALANCE_DESCRIPTION}
          >
            <MoneyInput
              allowNegative
              value={openingBalance}
              onValueChange={(value) => {
                setOpeningBalance(value);
                setFeedback(null);
              }}
              disabled={isPending}
            />
          </Field>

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
        </Card>
      </section>

      {children}

      {/* Smazání úplně dole, odděleně od běžných nastavení. */}
      <section>
        <SectionHeading
          title="Smazání peněženky"
          className="mb-0 min-h-15 py-4"
        />

        <Card
          as="div"
          edge="bleed"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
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
        </Card>
      </section>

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
    </div>
  );
}
