"use client";

import React, { useState } from "react";
import { Plus, Wallet, ArrowRight, MoreVertical, Edit2, Trash2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import WalletModal from "./WalletModal";
import DeleteWalletModal from "./DeleteWalletModal";

// Funkce pro formátování, možná už ji máš v lib/formatters
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', maximumFractionDigits: 0 }).format(amount);
};

export type WalletData = { id: string; name: string; color: string; balance: number };

export default function WalletsClient({ initialWallets }: { initialWallets: WalletData[] }) {
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [walletToEdit, setWalletToEdit] = useState<WalletData | null>(null);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [walletToDelete, setWalletToDelete] = useState<WalletData | null>(null);

  const openCreate = () => {
    setWalletToEdit(null);
    setIsWalletModalOpen(true);
  };

  const openEdit = (e: React.MouseEvent, wallet: WalletData) => {
    e.preventDefault(); // Zabráníme kliknutí na Link, který obaluje kartu
    setWalletToEdit(wallet);
    setIsWalletModalOpen(true);
  };

  const openDelete = (e: React.MouseEvent, wallet: WalletData) => {
    e.preventDefault();
    setWalletToDelete(wallet);
    setIsDeleteModalOpen(true);
  };

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-black tracking-tight text-foreground">
          Moje peněženky
        </h1>
        <p className="mt-3 font-medium text-foreground-muted">
          Vyberte si prostor, který chcete právě teď spravovat.
        </p>
      </div>

      {initialWallets.length === 0 ? (
        /* PRÁZDNÝ STAV */
        <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-20 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
            <Wallet size={40} />
          </div>
          <h2 className="text-2xl font-black text-foreground">Zatím tu nic není</h2>
          <p className="mt-2 max-w-xs font-medium text-foreground-muted">
            Vytvořte si svou první peněženku a začněte mít své finance pod kontrolou.
          </p>
          <button onClick={openCreate} className="mt-8 flex items-center gap-2 rounded-2xl bg-accent px-8 py-4 font-black text-white shadow-xl shadow-accent/20 transition-transform active:scale-95">
            <Plus size={20} /> Vytvořit peněženku
          </button>
        </div>
      ) : (
        /* STAV S OBSAHEM */
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {initialWallets.map((wallet) => (
            <Link 
              key={wallet.id} 
              href={`/${wallet.id}`} // Dynamický odkaz do peněženky!
              className="group relative overflow-hidden rounded-4xl border border-border/40 bg-surface p-8 transition-all hover:border-accent/40 hover:shadow-2xl hover:shadow-accent/10 block"
            >
              {/* Rychlé menu pro úpravu a smazání */}
              <div className="absolute right-4 top-4 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button onClick={(e) => openEdit(e, wallet)} className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground-muted hover:text-accent backdrop-blur-sm">
                  <Edit2 size={16} />
                </button>
                <button onClick={(e) => openDelete(e, wallet)} className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground-muted hover:text-error backdrop-blur-sm">
                  <Trash2 size={16} />
                </button>
              </div>

              <div className={cn("mb-6 h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-lg", wallet.color)}>
                <Wallet size={24} />
              </div>
              <h3 className="text-xl font-black text-foreground">{wallet.name}</h3>
              <p className="mt-1 text-2xl font-black text-accent">{formatCurrency(wallet.balance)}</p>
              
              <div className="mt-8 flex items-center gap-2 text-sm font-bold text-foreground-muted transition-colors group-hover:text-accent">
                Vstoupit <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
          
          <button onClick={openCreate} className="flex flex-col items-center justify-center rounded-4xl border-2 border-dashed border-border/60 p-8 transition-colors hover:border-accent/40 hover:bg-accent/5">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-accent">
              <Plus size={24} />
            </div>
            <span className="font-bold text-foreground-muted">Přidat další</span>
          </button>
        </div>
      )}

      {/* Modální okna */}
      <WalletModal 
        isOpen={isWalletModalOpen} 
        onClose={() => setIsWalletModalOpen(false)} 
        wallet={walletToEdit} 
      />

      <DeleteWalletModal 
        isOpen={isDeleteModalOpen} 
        onClose={() => setIsDeleteModalOpen(false)} 
        wallet={walletToDelete} 
      />
    </main>
  );
}