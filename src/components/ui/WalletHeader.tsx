"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { UserMenu } from "./UserMenu"; 

export function WalletHeader() {
  return (
    <header className="border-b border-border/40 bg-surface/30 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-lg">
            <Sparkles size={22} />
          </div>
          <span className="text-xl font-black tracking-tighter text-foreground">
            Budger<span className="text-accent">.</span>
          </span>
        </div>
        
        {/* Nové dropdown menu */}
        <UserMenu />
      </div>
    </header>
  );
}