"use client";

import React, { useState } from "react";
import { Plus, Wallet, ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";

// Mock data pro ukázku obou stavů
const MOCK_WALLETS = [
  { id: "1", name: "Osobní účet", balance: "45 200 Kč", color: "bg-accent" },
  { id: "2", name: "Společné úspory", balance: "128 000 Kč", color: "bg-emerald-500" },
];

export default function WalletsPage() {
  const [wallets] = useState(MOCK_WALLETS); // Pro prázdný stav změňte na []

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

      {wallets.length === 0 ? (
        /* PRÁZDNÝ STAV */
        <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-20 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
            <Wallet size={40} />
          </div>
          <h2 className="text-2xl font-black text-foreground">Zatím tu nic není</h2>
          <p className="mt-2 max-w-xs font-medium text-foreground-muted">
            Vytvořte si svou první peněženku a začněte mít své finance pod kontrolou.
          </p>
          <button className="mt-8 flex items-center gap-2 rounded-2xl bg-accent px-8 py-4 font-black text-white shadow-xl shadow-accent/20 transition-transform active:scale-95">
            <Plus size={20} /> Vytvořit peněženku
          </button>
        </div>
      ) : (
        /* STAV S OBSAHEM */
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => (
            <Link 
              key={wallet.id} 
              href="/" // Směřuje na dashboard
              className="group relative overflow-hidden rounded-[32px] border border-border/40 bg-surface p-8 transition-all hover:border-accent/40 hover:shadow-2xl hover:shadow-accent/10"
            >
              <div className={cn("mb-6 h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-lg", wallet.color)}>
                <Wallet size={24} />
              </div>
              <h3 className="text-xl font-black text-foreground">{wallet.name}</h3>
              <p className="mt-1 text-2xl font-black text-accent">{wallet.balance}</p>
              
              <div className="mt-8 flex items-center gap-2 text-sm font-bold text-foreground-muted transition-colors group-hover:text-accent">
                Vstoupit <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
          
          {/* Tlačítko pro přidání v mřížce */}
          <button className="flex flex-col items-center justify-center rounded-[32px] border-2 border-dashed border-border/60 p-8 transition-colors hover:border-accent/40 hover:bg-accent/5">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-accent">
              <Plus size={24} />
            </div>
            <span className="font-bold text-foreground-muted">Přidat další</span>
          </button>
        </div>
      )}
    </main>
  );
}