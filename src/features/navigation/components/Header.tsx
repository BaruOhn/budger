import React from "react";
import Link from "next/link";
import { Bell, User } from "lucide-react";
// Button import zde nemáš využitý, ale nechávám ho
import { Button } from "@/components/ui/Button"; 
import { UserMenu } from "@/components/ui/UserMenu";

export const Header = ({ walletId }: { walletId: string }) => {
  return (
    <header className="sticky top-0 z-40 h-20 bg-surface ml-8 rounded-bl-4xl">
      <div className="flex h-full items-center justify-between px-6 md:px-8">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground-muted">
            Dobrý den, <span className="font-bold text-foreground">Barbora.</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/notifikace" className="group">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-foreground-muted transition-all group-hover:bg-accent group-hover:text-accent-foreground">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-error text-xs text-white">
                3
              </span>
            </div>
          </Link>

          {/* Profil */}
          <UserMenu />
        </div>
      </div>
    </header>
  );
};