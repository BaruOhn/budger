"use client";

import React, {
  useEffect,
  useState,
  useTransition,
} from "react";

import {
  Check,
  Wallet,
} from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import { cn } from "@/lib/utils";

import {
  createWallet,
  updateWallet,
} from "../actions";

import { WalletData } from "./WalletsClient";

import {
  DEFAULT_WALLET_COLOR,
  resolveWalletColor,
  WALLET_COLORS,
} from "@/lib/walletColors";

export default function WalletModal({
  isOpen,
  onClose,
  wallet,
}: {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletData | null;
}) {
  const [name, setName] =
    useState("");

  const [color, setColor] =
    useState<string>(
      DEFAULT_WALLET_COLOR,
    );

  const [
    useDefaults,
    setUseDefaults,
  ] = useState(true);

  const [isPending, startTransition] =
    useTransition();

  const isEditing = Boolean(wallet);

  useEffect(() => {
    if (
      wallet &&
      isOpen
    ) {
      setName(wallet.name);

      setColor(
        resolveWalletColor(
          wallet.color,
        ),
      );

      return;
    }

    if (isOpen) {
      setName("");
      setColor(
        DEFAULT_WALLET_COLOR,
      );
      setUseDefaults(true);
    }
  }, [
    wallet,
    isOpen,
  ]);

  const handleSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedName =
      name.trim();

    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        if (wallet) {
          await updateWallet(
            wallet.id,
            {
              name: trimmedName,
              color,
            },
          );
        } else {
          await createWallet({
            name: trimmedName,
            color,
            useDefaultCategories:
              useDefaults,
          });
        }

        onClose();
      } catch {
        alert(
          "Peněženku se nepodařilo uložit.",
        );
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-sm flex-col gap-7"
      >
        {/* Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {isEditing
                ? "Upravit peněženku"
                : "Nová peněženka"}
            </h2>

            <p className="mt-2 text-sm font-medium text-foreground-muted">
              {isEditing
                ? "Uprav název nebo barvu peněženky."
                : "Vytvoř nový prostor pro své finance."}
            </p>
          </div>
        </div>

        <Field
          label="Název"
          htmlFor="walletName"
        >
          <input
            id="walletName"
            type="text"
            value={name}
            onChange={(event) =>
              setName(
                event.target.value,
              )
            }
            placeholder="Např. Osobní finance"
            required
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
          <p className="text-sm font-extrabold text-foreground-muted">
            Náhled
          </p>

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
                style={{
                  backgroundColor:
                    color,
                }}
              >
                <Wallet size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                  Peněženka
                </p>

                <p className="truncate font-black text-foreground">
                  {name.trim() ||
                    "Název peněženky"}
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
            {WALLET_COLORS.map(
              (walletColor) => {
                const isSelected =
                  color ===
                  walletColor;

                return (
                  <button
                    key={
                      walletColor
                    }
                    type="button"
                    onClick={() =>
                      setColor(
                        walletColor,
                      )
                    }
                    style={{
                      backgroundColor:
                        walletColor,
                    }}
                    aria-label={`Vybrat barvu ${walletColor}`}
                    aria-pressed={
                      isSelected
                    }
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
              },
            )}
          </div>
        </fieldset>

        {/* Default setup */}
        {!wallet && (
          <button
            type="button"
            role="switch"
            aria-checked={
              useDefaults
            }
            onClick={() =>
              setUseDefaults(
                (current) =>
                  !current,
              )
            }
            className={cn(
              "flex w-full items-center justify-between gap-4",
              "rounded-3xl border p-4",
              "text-left",
              "transition-[background-color,border-color]",

              useDefaults
                ? "border-primary/20 bg-primary-subtle"
                : "border-border bg-surface-subtle",
            )}
          >
            <div>
              <p className="text-sm font-black text-foreground">
                Výchozí kategorie a štítky
              </p>

              <p className="mt-1 text-xs font-medium leading-relaxed text-foreground-muted">
                Budger ti vytvoří sadu kategorií a štítků, abys mohl/a začít hned.
              </p>
            </div>

            <span
              className={cn(
                "relative h-8 w-14 shrink-0",
                "rounded-full",
                "transition-colors",

                useDefaults
                  ? "bg-primary"
                  : "bg-surface-active",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 size-6",
                  "rounded-full",
                  "bg-primary-foreground",
                  "shadow-sm",
                  "transition-transform",

                  useDefaults
                    ? "translate-x-7"
                    : "translate-x-1",
                )}
              />
            </span>
          </button>
        )}

        <Button
          variant="primary"
          size="lg"
          type="submit"
          disabled={
            isPending ||
            !name.trim()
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
}