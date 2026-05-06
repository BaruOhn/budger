"use client";

import React, { useState } from "react";
import { Plus, X, LucideIcon, FileUp, Hash, Repeat, PlusCircle } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import Link from "next/link";

// Mapa ikon pro dynamické vykreslování, pokud v konstantách používáš stringy
const IconMap: Record<string, LucideIcon> = {
  plus: Plus,
  "file-up": FileUp,
  hash: Hash,
  repeat: Repeat,
  "plus-circle": PlusCircle,
};

export interface ActionItem {
  id: string;
  label: string;
  icon: keyof typeof IconMap | LucideIcon;
  href?: string;
}

interface FloatingActionButtonProps {
  actions: ActionItem[];
  onAction?: (id: string) => void;
}

export default function FloatingActionButton({ actions, onAction }: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
 
  // Pokud není žádná akce, FAB nevykreslíme
  if (actions.length === 0) return null;

  const isSingleAction = actions.length === 1;
  const mainAction = actions[0];

  const handleMainClick = () => {
    if (isSingleAction) {
      // Jediná akce - pokud má href, navigujeme (řeší Link), jinak voláme onAction
      if (!mainAction.href && onAction) {
        onAction(mainAction.id);
      }
    } else {
      // Více akcí - přepínáme menu
      setIsOpen(!isOpen);
    }
  };

  const renderIcon = (icon: keyof typeof IconMap | LucideIcon, className?: string) => {
    const IconComponent = typeof icon === "string" ? IconMap[icon] : icon;
    return IconComponent ? <IconComponent className={className} size={24} /> : null;
  };

  // Vnitřní obsah tlačítka
  const ButtonContent = (
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-2xl shadow-accent/40 transition-transform active:scale-90">
      {isSingleAction ? (
        renderIcon(mainAction.icon)
      ) : (
        <div className="relative h-6 w-6">
          <Plus className={cn("absolute inset-0 transition-all duration-300", isOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} />
          <X className={cn("absolute inset-0 transition-all duration-300", isOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0")} />
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
      {/* Menu s akcemi - zobrazí se jen pokud je akcí více a je otevřeno */}
      {!isSingleAction && (
        <div className={cn("flex flex-col items-end gap-3 transition-all duration-300", isOpen ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
          {actions.map((action) => (
            <div key={action.id} className="flex items-center gap-3">
              <span className="rounded-lg bg-surface px-3 py-1.5 text-sm font-bold text-foreground shadow-sm border border-border/40">
                {action.label}
              </span>
              {action.href ? (
                <Link href={action.href} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground shadow-lg transition-transform hover:scale-110 active:scale-95">
                  {renderIcon(action.icon, "w-5 h-5")}
                </Link>
              ) : (
                <button
                  onClick={() => {
                    onAction?.(action.id);
                    setIsOpen(false);
                  }}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground shadow-lg transition-transform hover:scale-110 active:scale-95"
                >
                  {renderIcon(action.icon, "w-5 h-5")}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Hlavní tlačítko */}
      {isSingleAction && mainAction.href ? (
        <Link href={mainAction.href} aria-label={mainAction.label}>
          {ButtonContent}
        </Link>
      ) : (
        <button onClick={handleMainClick} aria-label={isSingleAction ? mainAction.label : "Otevřít menu akcí"}>
          {ButtonContent}
        </button>
      )}
    </div>
  );
}