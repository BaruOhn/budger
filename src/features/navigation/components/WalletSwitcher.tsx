"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, Check, Plus, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

// Definice typu pro data, která sem pošleme ze serveru
interface WalletOption {
  id: string;
  name: string;
  color: string;
}

export default function WalletSwitcher({ 
  wallets, 
  currentWalletId 
}: { 
  wallets: WalletOption[];
  currentWalletId: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const currentWallet = wallets.find(w => w.id === currentWalletId) || wallets[0];

  // Zavření dropdownu po kliknutí mimo
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (walletId: string) => {
    setIsOpen(false);
    if (walletId !== currentWalletId) {
      router.push(`/${walletId}`);
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {/* Hlavní tlačítko switcheru */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-surface p-3 transition-all hover:bg-surface-hover border border-border/50 shadow-sm"
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div 
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-inner"
            style={{ backgroundColor: currentWallet?.color || "#3B82F6" }}
          >
            <Wallet size={20} />
          </div>
          <div className="flex flex-col items-start truncate">
            <span className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
              Pracovní prostor
            </span>
            <span className="truncate text-sm font-black text-foreground">
              {currentWallet?.name || "Načítání..."}
            </span>
          </div>
        </div>
        <ChevronsUpDown size={18} className="text-foreground-muted shrink-0" />
      </button>

      {/* Rozbalovací menu (Dropdown) */}
      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-full origin-top rounded-2xl border border-border/50 bg-background p-2 shadow-xl animate-in fade-in zoom-in-95">
          <p className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Vaše peněženky
          </p>
          <div className="flex flex-col gap-1">
            {wallets.map((wallet) => (
              <button
                key={wallet.id}
                onClick={() => handleSelect(wallet.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition-colors hover:bg-surface",
                  currentWalletId === wallet.id ? "text-foreground" : "text-foreground-muted"
                )}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="h-3 w-3 rounded-full" 
                    style={{ backgroundColor: wallet.color }}
                  />
                  {wallet.name}
                </div>
                {currentWalletId === wallet.id && <Check size={16} className="text-foreground" />}
              </button>
            ))}
          </div>

          <div className="my-2 h-px w-full bg-border/50" />

          <button
            onClick={() => {
              setIsOpen(false);
              router.push("/penezenky"); // Odkaz na správu/přidání peněženek
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-surface border border-border">
              <Plus size={14} />
            </div>
            Přidat peněženku
          </button>
        </div>
      )}
    </div>
  );
}