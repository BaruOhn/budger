import React from "react";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <WalletHeader />

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 md:py-12 lg:px-8">
        {children}
      </main>
    </div>
  );
}
