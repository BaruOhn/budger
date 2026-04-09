"use client";

import Link from "next/link";
import React from "react";
import { FileUp, PenSquare, Plus, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { FloatingActionItem, FloatingActionIcon } from "@/types/floatingAction";

function getIcon(icon: FloatingActionIcon) {
  switch (icon) {
    case "upload":
      return FileUp;
    case "edit":
      return PenSquare;
    case "target":
      return Target;
    default:
      return Plus;
  }
}

export default function FloatingActionButton({
  actions = [],
  className,
  onAction,
}: {
  actions?: FloatingActionItem[];
  className?: string;
  onAction?: (actionId: string) => void;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current) return;

      if (!containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={cn("fixed bottom-8 right-8 z-40 flex flex-col items-end gap-3", className)}
    >
      {isOpen && actions.length > 0 && (
        <div className="min-w-[260px] overflow-hidden rounded-2xl border border-secondary bg-surface shadow-2xl">
          <ul className="divide-y divide-secondary">
            {actions.map((action) => {
              const Icon = getIcon(action.icon);

              if (action.href) {
                return (
                  <li key={action.id}>
                    <Link
                      href={action.href}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-primary hover:text-accent"
                      onClick={() => setIsOpen(false)}
                    >
                      <Icon size={18} />
                      <span>{action.label}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={action.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-bold text-foreground transition-colors hover:bg-primary hover:text-accent"
                    onClick={() => {
                      setIsOpen(false);
                      onAction?.(action.id);
                    }}
                  >
                    <Icon size={18} />
                    <span>{action.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button
        type="button"
        aria-label={isOpen ? "Zavřít nabídku" : "Přidat"}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previous) => !previous)}
        className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent bg-surface text-accent shadow-lg transition-all duration-200 hover:scale-105 hover:bg-accent hover:text-foreground"
      >
        <Plus
          size={28}
          className={cn("transition-transform duration-200", isOpen && "rotate-45")}
        />
      </button>
    </div>
  );
}