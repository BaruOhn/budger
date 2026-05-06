import React from "react";
import { WalletHeader } from "@/components/ui/WalletHeader";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <WalletHeader />
      <main className="mx-auto max-w-4xl p-6 py-12">
        {children}
      </main>
    </div>
  );
}