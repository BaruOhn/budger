"use client";

import {
  useState,
  useRef,
  useEffect,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Plus,
  FileUp,
  PenSquare,
  Target,
  LucideIcon,
} from "lucide-react";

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
  className,
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (
        !containerRef.current?.contains(
          event.target as Node,
        )
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handler);
    }

    return () => {
      document.removeEventListener(
        "mousedown",
        handler,
      );
    };
  }, [isOpen]);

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

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed bottom-8 right-8 z-50",
        "flex flex-col items-end gap-3",
        className,
      )}
    >
      {isOpen && actions.length > 1 && (
        <div
          className={cn(
            "mb-2 min-w-60 overflow-hidden",
            "rounded-3xl border border-border",
            "bg-surface shadow-2xl",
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
          "border border-primary",
          "bg-primary text-primary-foreground",
          "shadow-xl",
          "hover:bg-primary-hover",
          "hover:text-primary-foreground",
          "transition-transform duration-300",
          isOpen && "rotate-45",
        )}
        onClick={handleMainButtonClick}
        aria-haspopup={
          actions.length > 1 ? "menu" : undefined
        }
        aria-expanded={
          actions.length > 1 ? isOpen : undefined
        }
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
    </div>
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
    "text-left text-sm font-bold",
    "text-foreground",
    "transition-colors",
    "hover:bg-surface-hover hover:text-primary",
  );

  if (action.href) {
    return (
      <Link
        href={action.href}
        className={baseClassName}
        onClick={onClick}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={baseClassName}
      onClick={onClick}
    >
      {content}
    </button>
  );
}