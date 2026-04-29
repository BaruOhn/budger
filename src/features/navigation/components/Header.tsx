import React from "react";
import Link from "next/link";
import { Bell, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const Header = () => {
  return (
    <header className="sticky top-0 z-40 h-20 bg-surface ml-8 rounded-bl-4xl">
      <div className="flex h-full items-center justify-between px-6 md:px-8">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground-muted">
            Dobrý den, <span className="font-bold text-foreground">Barbora.</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifikace */}
          <Button variant="icon" aria-label="Notifikace" className="relative">
            <Bell size={20} />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-error ring-2 ring-background" />
          </Button>

          {/* Profil */}
          <Link href="/profil">
            <Button variant="icon" asChild aria-label="Profil uživatele">
              <UserCircle size={22} />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
};

