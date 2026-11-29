"use client";

import React, { useState, useTransition } from "react";
import { Check, Copy, PackageOpen, Sparkles, Wallet } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import { cn } from "@/lib/utils";

import { createWallet, updateWallet } from "../actions";
import { MAX_WALLET_NAME_LENGTH } from "../validation";

import type {
  WalletCopySource,
  WalletData,
  WalletSetup,
  WalletSetupMode,
} from "../types";

import { DEFAULT_COLOR, DEFAULT_COLORS } from "@/lib/defaultColors";

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletData | null;

  sourceWallets: readonly WalletCopySource[];
}

export default function WalletModal({
  isOpen,
  onClose,
  wallet,
  sourceWallets,
}: WalletModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <WalletModalContent
      key={wallet?.id ?? "new-wallet"}
      onClose={onClose}
      wallet={wallet}
      sourceWallets={sourceWallets}
    />
  );
}

function WalletModalContent({
  onClose,
  wallet,
  sourceWallets,
}: Omit<WalletModalProps, "isOpen">) {
  const [name, setName] = useState(() => wallet?.name ?? "");

  const [color, setColor] = useState<string>(
    () => wallet?.color || DEFAULT_COLOR,
  );

  const [setupMode, setSetupMode] = useState<WalletSetupMode>("defaults");

  const [sourceWalletId, setSourceWalletId] = useState(
    () => sourceWallets[0]?.id ?? "",
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const isEditing = Boolean(wallet);

  const changeSetupMode = (mode: WalletSetupMode) => {
    if (mode === "copy" && sourceWallets.length === 0) {
      return;
    }

    setSetupMode(mode);

    if (mode === "copy" && !sourceWalletId) {
      setSourceWalletId(sourceWallets[0]?.id ?? "");
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    const setup: WalletSetup =
      setupMode === "copy"
        ? {
            mode: "copy",

            sourceWalletId,
          }
        : setupMode === "defaults"
          ? { mode: "defaults" }
          : { mode: "empty" };

    if (!wallet && setup.mode === "copy" && !setup.sourceWalletId) {
      setError("Vyberte zdrojovou peněženku.");

      return;
    }

    startTransition(async () => {
      const result = wallet
        ? await updateWallet(wallet.id, { name: trimmedName, color })
        : await createWallet({ name: trimmedName, color, setup });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  return (
    <Modal isOpen onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-sm flex-col gap-7"
      >
        {/* Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {isEditing ? "Upravit peněženku" : "Nová peněženka"}
            </h2>

            <p className="mt-2 text-sm font-medium text-foreground-muted">
              {isEditing
                ? "Uprav název nebo barvu peněženky."
                : "Vytvoř nový prostor pro své finance."}
            </p>
          </div>
        </div>

        <Field label="Název" htmlFor="walletName">
          <input
            id="walletName"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Např. Osobní finance"
            required
            maxLength={MAX_WALLET_NAME_LENGTH}
            className="
              w-full
              bg-transparent
              text-lg font-bold
              text-foreground
              outline-none
              placeholder:text-foreground-disabled
            "
          />
        </Field>

        {/* Preview */}
        <div className="space-y-3">
          <p className="text-sm font-extrabold text-foreground-muted">Náhled</p>

          <div className="rounded-3xl bg-surface-subtle p-4">
            <div className="flex items-center gap-3">
              <div
                className="
                  flex size-11
                  shrink-0
                  items-center justify-center
                  rounded-3xl
                  text-white
                "
                style={{ backgroundColor: color }}
              >
                <Wallet size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                  Peněženka
                </p>

                <p className="truncate font-black text-foreground">
                  {name.trim() || "Název peněženky"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Color */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-extrabold text-foreground-muted">
            Barva
          </legend>

          <div className="flex flex-wrap gap-3">
            {DEFAULT_COLORS.map((walletColor) => {
              const isSelected = color === walletColor;

              return (
                <button
                  key={walletColor}
                  type="button"
                  onClick={() => setColor(walletColor)}
                  style={{ backgroundColor: walletColor }}
                  aria-label={`Vybrat barvu ${walletColor}`}
                  aria-pressed={isSelected}
                  className={cn(
                    "relative size-10 rounded-full",
                    "transition-[transform,box-shadow,opacity]",
                    "focus-visible:outline-none",
                    "focus-visible:ring-4",
                    "focus-visible:ring-focus-ring/30",

                    isSelected
                      ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface"
                      : "opacity-75 hover:scale-110 hover:opacity-100",
                  )}
                >
                  {isSelected && (
                    <Check
                      size={17}
                      className="
                          absolute inset-0
                          m-auto
                          text-white
                        "
                    />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Initial setup */}
        {!wallet && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-extrabold text-foreground-muted">
              Počáteční nastavení
            </legend>

            <div
              role="radiogroup"
              aria-label="Počáteční nastavení peněženky"
              className="grid gap-2"
            >
              <SetupOption
                checked={setupMode === "defaults"}
                title="Výchozí sada"
                description="Vytvoří standardní kategorie a štítky Budgeru."
                icon={<Sparkles size={18} aria-hidden />}
                onClick={() => changeSetupMode("defaults")}
              />

              <SetupOption
                checked={setupMode === "copy"}
                title="Zkopírovat z peněženky"
                description={
                  sourceWallets.length > 0
                    ? "Přenese aktivní kategorie a štítky včetně názvů, ikon a barev."
                    : "Nejdřív musí existovat jiná peněženka."
                }
                icon={<Copy size={18} aria-hidden />}
                disabled={sourceWallets.length === 0}
                onClick={() => changeSetupMode("copy")}
              />

              <SetupOption
                checked={setupMode === "empty"}
                title="Prázdná peněženka"
                description="Kategorie a štítky si vytvoříte později ručně."
                icon={<PackageOpen size={18} aria-hidden />}
                onClick={() => changeSetupMode("empty")}
              />
            </div>

            {setupMode === "copy" && (
              <Field label="Zdrojová peněženka" htmlFor="source-wallet">
                <select
                  id="source-wallet"
                  value={sourceWalletId}
                  onChange={(event) => setSourceWalletId(event.target.value)}
                  disabled={isPending}
                  required
                  className="
            w-full
            cursor-pointer
            bg-transparent
            py-2
            font-bold
            text-foreground
            outline-none
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
                >
                  {sourceWallets.map((sourceWallet) => (
                    <option key={sourceWallet.id} value={sourceWallet.id}>
                      {sourceWallet.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </fieldset>
        )}

        {error && (
          <InlineAlert tone="danger" title="Peněženku se nepodařilo uložit">
            {error}
          </InlineAlert>
        )}

        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={
            isPending ||
            !name.trim() ||
            (!wallet && setupMode === "copy" && !sourceWalletId)
          }
          className="mt-2 h-16"
        >
          {isPending
            ? "Ukládám..."
            : isEditing
              ? "Uložit změny"
              : "Vytvořit peněženku"}
        </Button>
      </form>
    </Modal>
  );
  function SetupOption({
    checked,
    title,
    description,
    icon,
    disabled = false,
    onClick,
  }: {
    checked: boolean;
    title: string;
    description: string;
    icon: React.ReactNode;
    disabled?: boolean;
    onClick: () => void;
  }) {
    return (
      <button
        type="button"
        role="radio"
        aria-checked={checked}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "flex w-full items-start gap-4",
          "rounded-3xl border p-4",
          "text-left",
          "transition-colors",
          "focus-visible:outline-none",
          "focus-visible:ring-2",
          "focus-visible:ring-focus-ring",
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",

          checked
            ? "border-primary/20 bg-primary-subtle"
            : "border-border bg-surface-subtle hover:bg-surface-hover",
        )}
      >
        <span
          className={cn(
            "flex size-10 shrink-0",
            "items-center justify-center",
            "rounded-3xl",

            checked
              ? "bg-primary text-primary-foreground"
              : "bg-surface-active text-foreground-muted",
          )}
        >
          {icon}
        </span>

        <span className="min-w-0">
          <span className="block text-sm font-black text-foreground">
            {title}
          </span>

          <span className="mt-1 block text-xs font-medium leading-relaxed text-foreground-muted">
            {description}
          </span>
        </span>

        <span
          aria-hidden
          className={cn(
            "ml-auto mt-1",
            "flex size-5 shrink-0",
            "items-center justify-center",
            "rounded-full border-2",

            checked ? "border-primary bg-primary" : "border-border-strong",
          )}
        >
          {checked && <Check size={12} className="text-primary-foreground" />}
        </span>
      </button>
    );
  }
}
