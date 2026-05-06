"use client";

import React, { useState, useRef, useEffect } from "react";
import { User, Languages, Moon, Sun, LogOut, ChevronRight } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { cn } from "@/shared/lib/utils";

export function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  // Zavření při kliknutí mimo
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

  return (
    <div className="relative" ref={menuRef}>
      {/* Spouštěč (Ikona profilu) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl transition-all active:scale-95",
          isOpen ? "bg-primary text-accent shadow-inner" : "bg-surface hover:bg-primary/50 text-foreground"
        )}
      >
        <User size={20} />
      </button>

      {/* Popup Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-64 origin-top-right rounded-2xl border border-border bg-primary p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-200 z-50">
          
          {/* Skupina 1: Profil */}
          <div className="px-2 py-2">
            <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-foreground-muted/60">Uživatel</p>
            <button
              onClick={() => { router.push("/profil"); setIsOpen(false); }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-primary/50"
            >
              <div className="flex items-center gap-3">
                <User size={18} className="text-accent" />
                <span>Můj profil</span>
              </div>
              <ChevronRight size={14} className="text-foreground-muted" />
            </button>
          </div>

          <div className="my-1 border-t border-border/40" />

          {/* Skupina 2: Nastavení */}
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

          {/* Skupina 3: Odhlášení */}
          <div className="px-2 py-2">
            <button
              onClick={() => router.push("/login")}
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