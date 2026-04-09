import React from "react";
import Link from "next/link";
import { Bell, User, User2, User2Icon, UserCheck, UserCircle, UserCircle2 } from "lucide-react";

const Header = () => {
  return (
    <header className="top-0 ml-4 z-40 h-20 rounded-bl-4xl bg-surface">
      <div className="flex h-full items-center justify-between pl-6 pr-6 md:pl-8 md:pr-8">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Dobrý den, Barbora.</p>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          <button
            type="button"
            aria-label="Notifikace"
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary hover:text-accent"
          >
            <Bell size={20} />
            <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-error ring-2 ring-background" />
          </button>

          <Link
            href="/profil"
            aria-label="Profil uživatele"
            className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary hover:text-accent"
          >
            <UserCircle size={20} />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;