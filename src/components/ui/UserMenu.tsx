"use client";

import React, { useState, useRef, useEffect } from "react";
import { User, Languages, Moon, Sun, LogOut, ChevronRight } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
// 1. Přidáme useSession k importům
import { signOut, useSession } from "next-auth/react";

export function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session } = useSession(); // 2. Získáme data o přihlášeném uživateli
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  // Získání jména nebo e-mailu pro zobrazení
  const userName = session?.user?.name || session?.user?.email || "Uživatel";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDark = resolvedTheme === "dark";

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login", redirect: true });
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl transition-all active:scale-95",
          isOpen ? "bg-primary text-accent shadow-inner" : "bg-surface hover:bg-primary/50 text-foreground"
        )}
      >
        <User size={20} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-64 origin-top-right rounded-2xl border border-border bg-primary p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-200 z-50">
          
          <div className="px-2 py-2">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-foreground-muted/60">Uživatel</p>
            <button
              onClick={() => { router.push("/profil"); setIsOpen(false); }}
              className="flex w-full items-center justify-between rounded-xl px-1 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-primary/50"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center text-accent">
                   <User size={18} />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="block truncate max-w-35">{userName}</span>
                  <span className="text-[10px] font-medium text-foreground-muted">Zobrazit profil</span>
                </div>
              </div>
              <ChevronRight size={14} className="text-foreground-muted" />
            </button>
          </div>

          <div className="my-1 border-t border-border/40" />

          <div className="px-2 py-2">
            <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-foreground-muted/60">Nastavení</p>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-primary/50">
              <Languages size={18} className="text-foreground-muted" />
              <div className="flex flex-1 items-center justify-between">
                <span>Jazyk</span>
                <span className="text-[10px] text-accent uppercase">CZ</span>
              </div>
            </button>
            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-primary/50"
            >
              {isDark ? <Sun size={18} className="text-foreground-muted" /> : <Moon size={18} className="text-foreground-muted" />}
              <span>{isDark ? "Světlý režim" : "Tmavý režim"}</span>
            </button>
          </div>

          <div className="my-1 border-t border-border/40" />

          <div className="px-2 py-2">
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-error transition-colors hover:bg-error/5"
            >
              <LogOut size={18} />
              <span>Odhlásit se</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}