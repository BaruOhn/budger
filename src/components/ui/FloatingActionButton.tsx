"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation"; 
import { Plus, FileUp, PenSquare, Target, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface FloatingActionItem {
  readonly id: string;
  readonly label: string;
  readonly icon: "upload" | "edit" | "target" | "plus"; 
  readonly href?: string;
}

interface FloatingActionButtonProps {
  actions?: readonly FloatingActionItem[]; 
  onAction?: (id: string) => void;
  className?: string;
}

const ICON_MAP: Record<string, LucideIcon> = {
  upload: FileUp,
  edit: PenSquare,
  target: Target,
  plus: Plus,
};

export default function FloatingActionButton({ 
  actions = [], 
  onAction,
  className 
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter(); // Inicializace routeru

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // Nový handler pro hlavní tlačítko
  const handleMainButtonClick = () => {
    if (actions.length === 1) {
      const action = actions[0];
      // Pokud má akce href, přesměrujeme ihned
      if (action.href) {
        router.push(action.href);
      }
      // Vždy zavoláme onAction
      onAction?.(action.id);
    } else {
      // Pro více akcí (nebo 0) standardně otevíráme/zavíráme menu
      setIsOpen(!isOpen);
    }
  };

  return (
    <div 
      ref={containerRef} 
      className={cn("fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3", className)}
    >
      {/* Změna podmínky na actions.length > 1, aby se popup zaručeně nevykreslil pro 1 akci */}
      {isOpen && actions.length > 1 && (
        <div className="mb-2 min-w-60 animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
          <ul className="divide-y divide-border/50">
            {actions.map((action) => (
              <li key={action.id}>
                <ActionItem 
                  action={action} 
                  onClick={() => {
                    setIsOpen(false);
                    onAction?.(action.id);
                  }} 
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      <Button
        variant="icon"
        className={cn(
          "h-16 w-16 border border-accent bg-accent text-foreground hover:bg-accent-hover hover:text-foreground hover:shadow-xl transition-transform duration-300", 
          isOpen && "rotate-45"
        )}
        onClick={handleMainButtonClick}
        aria-label={actions.length === 1 ? actions[0].label : (isOpen ? "Zavřít menu" : "Otevřít menu")}
      >
        <Plus size={28} />
      </Button>
    </div>
  );
}

function ActionItem({ 
  action, 
  onClick 
}: { 
  action: FloatingActionItem; 
  onClick: () => void 
}) {
  const Icon = ICON_MAP[action.icon] || Plus;
  
  const content = (
    <>
      <span className="text-foreground-muted group-hover:text-accent transition-colors">
        <Icon size={18} />
      </span>
      <span>{action.label}</span>
    </>
  );

  const baseClassName = "group flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-bold text-foreground transition-colors hover:bg-primary hover:text-accent";

  if (action.href) {
    return (
      <Link href={action.href} className={baseClassName} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={baseClassName} onClick={onClick}>
      {content}
    </button>
  );
}