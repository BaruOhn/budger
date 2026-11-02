import React from "react";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";

export default function WalletsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Použití separované komponenty */}
      <WalletHeader />

      <main className="mx-auto max-w-7xl p-6 py-12">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
    </div>
  );
}
