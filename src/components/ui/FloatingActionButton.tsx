"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Plus,
  Minus,
  FileUp,
  PenSquare,
  Target,
  LucideIcon,
} from "lucide-react";

import { useMobileMenu } from "@/features/navigation/components/MobileMenu";
import { cn } from "@/lib/utils";

import { Button } from "./Button";
import { TEXT } from "@/components/ui/typography";

interface FloatingActionItem {
  readonly id: string;
  readonly label: string;
  readonly icon: "upload" | "edit" | "target" | "plus" | "minus";
  readonly href?: string;
}

interface FloatingActionButtonProps {
  actions?: readonly FloatingActionItem[];
  onAction?: (id: string) => void;
  className?: string;
}

// Prázdné přihlášení pro `useSyncExternalStore` – hodnota se nemění.
const subscribeNothing = () => () => {};

const ICON_MAP: Record<string, LucideIcon> = {
  upload: FileUp,
  edit: PenSquare,
  target: Target,
  plus: Plus,
  minus: Minus,
};

export default function FloatingActionButton({
  actions = [],
  onAction,
  className,
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const mobileMenu = useMobileMenu();

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    // Escape zavře rozbalené akce (FE-8).
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handler);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  /*
   * Tlačítko se vykresluje přes portál do `body`, až v prohlížeči.
   * Stránky ho mají v akcích hlavičky, která je na mobilu ve spodní
   * vrstvě pod obsahem (`PageHeader`) – uvnitř ní by se „+“ schovalo
   * pod obsah. `useSyncExternalStore` vrátí na serveru `false`.
   */
  const isClient = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

  // Přes otevřené mobilní menu se tlačítko nezobrazuje.
  if (mobileMenu?.isOpen || !isClient) {
    return null;
  }

  const handleMainButtonClick = () => {
    if (actions.length === 1) {
      const action = actions[0];

      if (action.href) {
        router.push(action.href);
      }

      onAction?.(action.id);
      return;
    }

    if (actions.length > 1) {
      setIsOpen((current) => !current);
    }
  };

  return createPortal(
    <div
      ref={containerRef}
      className={cn(
        /*
         * Jen na mobilu, nad spodní lištou (64 px + okraj iPhonu, FE-1);
         * na větší obrazovce jsou akce vedle nadpisu stránky.
         */
        "fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-50",
        "md:hidden",
        "flex flex-col items-end gap-3",
        className,
      )}
    >
      {isOpen && actions.length > 1 && (
        <div
          className={cn(
            "mb-2 min-w-60 overflow-hidden",
            "rounded-surface",
            "bg-surface shadow-overlay",
            "animate-in fade-in slide-in-from-bottom-4",
          )}
        >
          <ul className="divide-y divide-border">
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
        size="lg"
        className={cn(
          "size-16",
          "bg-primary text-primary-foreground",
          "shadow-floating",
          "hover:bg-primary-hover",
          "hover:text-primary-foreground",
          "transition-transform duration-300",
          isOpen && "rotate-45",
        )}
        onClick={handleMainButtonClick}
        aria-haspopup={actions.length > 1 ? "menu" : undefined}
        aria-expanded={actions.length > 1 ? isOpen : undefined}
        aria-label={
          actions.length === 1
            ? actions[0].label
            : isOpen
              ? "Zavřít menu"
              : "Otevřít menu"
        }
      >
        <Plus size={28} />
      </Button>
    </div>,
    document.body,
  );
}

function ActionItem({
  action,
  onClick,
}: {
  action: FloatingActionItem;
  onClick: () => void;
}) {
  const Icon = ICON_MAP[action.icon] || Plus;

  const content = (
    <>
      <span
        className={cn(
          "text-foreground-muted transition-colors",
          "group-hover:text-primary",
        )}
      >
        <Icon size={18} />
      </span>

      <span>{action.label}</span>
    </>
  );

  const baseClassName = cn(
    "group flex w-full items-center gap-3",
    "px-4 py-3.5",
    TEXT.strong,
    "text-left",
    "text-foreground",
    "transition-colors",
    "hover:bg-surface-hover hover:text-primary",
  );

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
