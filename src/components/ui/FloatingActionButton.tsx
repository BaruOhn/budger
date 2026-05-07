"use client";

import React, { useState, useRef, useEffect } from "react";
import { Plus, X, LucideIcon, FileUp, Hash, Repeat, PlusCircle, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

const IconMap = {
  plus: Plus,
  "file-up": FileUp,
  hash: Hash,
  repeat: Repeat,
  "plus-circle": PlusCircle,
  target: Target,
} satisfies Record<string, LucideIcon>;

export interface ActionItem {
  id: string;
  label: string;
  icon: keyof typeof IconMap | LucideIcon;
  href?: string;
}

interface FloatingActionButtonProps {
  actions: readonly ActionItem[];
  onAction?: (id: string) => void;
}

export default function FloatingActionButton({ actions, onAction }: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
 
  // Zavření při kliknutí mimo panel
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (actions.length === 0) return null;

  const isSingleAction = actions.length === 1;
  const mainAction = actions[0];

  const renderIcon = (icon: keyof typeof IconMap | LucideIcon, className?: string) => {
    const IconComponent = typeof icon === "string" ? IconMap[icon] : icon;
    return IconComponent ? <IconComponent className={className} size={20} /> : null;
  };

  const handleActionClick = (id: string) => {
    onAction?.(id);
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end" ref={menuRef}>
      {/* Panel s akcemi */}
      {!isSingleAction && (
        <div 
          className={cn(
            "mb-4 min-w-55 overflow-hidden rounded-2xl border border-border/40 bg-primary shadow-2xl transition-all duration-300 origin-bottom-right",
            isOpen 
              ? "scale-100 opacity-100 translate-y-0" 
              : "scale-95 opacity-0 translate-y-4 pointer-events-none"
          )}
        >
          <div className="flex flex-col p-1.5">
            {actions.map((action, index) => {
              const isLast = index === actions.length - 1;
              const content = (
                <>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/50 text-foreground transition-colors group-hover:bg-accent group-hover:text-white">
                    {renderIcon(action.icon, "transition-transform group-hover:scale-110")}
                  </div>
                  <span className="flex-1 text-sm font-bold">{action.label}</span>
                </>
              );

              const itemClassName = cn(
                "group flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-foreground transition-all duration-200 hover:bg-surface-hover hover:text-accent"
              );

              return (
                <React.Fragment key={action.id}>
                  {action.href ? (
                    <Link href={action.href} className={itemClassName} onClick={() => setIsOpen(false)}>
                      {content}
                    </Link>
                  ) : (
                    <button onClick={() => handleActionClick(action.id)} className={itemClassName}>
                      {content}
                    </button>
                  )}
                  {!isLast && <div className="mx-3 border-t border-border/20" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* Hlavní spouštěcí tlačítko */}
      <button
        onClick={() => isSingleAction ? (mainAction.href ? null : handleActionClick(mainAction.id)) : setIsOpen(!isOpen)}
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-full bg-accent text-white shadow-2xl shadow-accent/40 transition-all active:scale-90 hover:scale-105",
          isOpen && "rotate-0"
        )}
      >
        {isSingleAction && mainAction.href ? (
          <Link href={mainAction.href}>{renderIcon(mainAction.icon, "w-7 h-7")}</Link>
        ) : (
          <div className="relative h-7 w-7">
            <Plus className={cn("absolute inset-0 transition-all duration-300", isOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} size={28} />
            <X className={cn("absolute inset-0 transition-all duration-300", isOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0")} size={28} />
          </div>
        )}
      </button>
    </div>
  );
}