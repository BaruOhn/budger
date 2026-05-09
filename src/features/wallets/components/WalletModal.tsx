"use client";

import React, { useState, useEffect, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { createWallet, updateWallet } from "../actions";
import { WalletData } from "./WalletsClient";

const WALLET_COLORS = [
  "bg-accent", "bg-emerald-500", "bg-blue-500", "bg-rose-500", "bg-purple-500", "bg-amber-500"
];

export default function WalletModal({ isOpen, onClose, wallet }: { isOpen: boolean; onClose: () => void; wallet: WalletData | null }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [useDefaults, setUseDefaults] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (wallet && isOpen) {
      setName(wallet.name);
      setColor(wallet.color);
    } else if (isOpen) {
      setName("");
      setColor(WALLET_COLORS[0]);
      setUseDefaults(true);
    }
  }, [wallet, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      if (wallet) {
        await updateWallet(wallet.id, { name, color });
      } else {
        await createWallet({ name, color, useDefaultCategories: useDefaults });
      }
      onClose();
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6 w-full max-w-sm mx-auto">
        <h2 className="text-2xl font-black text-center">{wallet ? "Upravit peněženku" : "Nová peněženka"}</h2>

        <Field label="Název" htmlFor="walletName">
          <input
            id="walletName"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="např. Osobní účet"
            required
            className="w-full bg-transparent text-lg font-bold outline-none placeholder:text-foreground-muted"
          />
        </Field>

        <div className="space-y-3">
          <span className="text-sm font-extrabold text-foreground-muted">Barva</span>
          <div className="flex gap-3 flex-wrap">
            {WALLET_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={cn("h-10 w-10 rounded-full transition-transform", c, color === c ? "ring-4 ring-offset-2 ring-offset-surface ring-accent scale-110" : "hover:scale-110 opacity-70")}
              />
            ))}
          </div>
        </div>

        {/* Checkbox pouze při vytváření nové */}
        {!wallet && (
          <label className="flex items-center gap-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={useDefaults} 
              onChange={(e) => setUseDefaults(e.target.checked)}
              className="w-5 h-5 accent-accent"
            />
            <span className="text-sm font-semibold text-foreground">Vygenerovat výchozí kategorie a štítky</span>
          </label>
        )}

        <Button variant="primary" type="submit" disabled={isPending || !name.trim()} className="mt-4">
          {isPending ? "Ukládám..." : "Uložit"}
        </Button>
      </form>
    </Modal>
  );
}