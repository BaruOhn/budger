import React from "react";
import { Wallet, ContactRound } from "lucide-react";

export default function UserCreditCard({ name }: { name: string }) {
  return (
    <div className="relative aspect-[1.58/1] w-full max-w-md overflow-hidden rounded-4xl bg-linear-to-br from-accent to-accent/60 p-8 shadow-2xl shadow-accent/20 transition-transform hover:scale-[1.02] hover:shadow-accent/40">
      {/* Vizuální prvky karty */}
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
            <Wallet className="text-white" size={28} />
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60">Premium Member</p>
            <h3 className="text-lg font-black text-white">Budger<span className="text-white/40">.</span></h3>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex h-10 w-14 rounded-lg bg-white/10 backdrop-blur-sm shadow-inner" /> 
          
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/70">Card Holder</p>
            <p className="text-2xl font-black tracking-tight text-white uppercase">{name}</p>
          </div>
        </div>
      </div>

      {/* Dekorativní kruhy na pozadí */}
      <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-accent-foreground/10 blur-2xl" />
    </div>
  );
}