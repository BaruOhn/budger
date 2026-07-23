// src/components/ui/UserMenu.tsx
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  User,
  Moon,
  Sun,
  LogOut,
  ChevronRight,
} from "lucide-react";

import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

import { cn } from "@/lib/utils";

export function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);

  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();

  const router = useRouter();

  const menuRef = useRef<HTMLDivElement>(null);

  const userName =
    session?.user?.name ||
    session?.user?.email ||
    "Uživatel";

  useEffect(() => {
    const handleClickOutside = (
      event: MouseEvent,
    ) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node,
        )
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );
    };
  }, []);

  const isDark = resolvedTheme === "dark";

  const handleSignOut = async () => {
    await signOut({
      callbackUrl: "/login",
      redirect: true,
    });
  };

  return (
    <div
      ref={menuRef}
      className="relative cursor-pointer"
    >
      <button
        type="button"
        onClick={() => {
          setIsOpen((current) => !current);
        }}
        className={cn(
          "flex size-10 items-center justify-center",
          "rounded-3xl",
          "transition-[transform,background-color,color]",
          "active:scale-95",
          isOpen
            ? "bg-primary-subtle text-primary"
            : "bg-surface text-foreground hover:bg-surface-hover",
        )}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <User size={20} />
      </button>

      {isOpen && (
        <div
          className={cn(
            "absolute right-0 z-50 mt-3 w-64",
            "origin-top-right",
            "rounded-3xl border border-border",
            "bg-surface p-2 shadow-2xl",
            "animate-in fade-in zoom-in-95 duration-200",
          )}
        >
          <div className="px-2 py-2">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-foreground-disabled">
              Uživatel
            </p>

            <button
              type="button"
              onClick={() => {
                router.push("/profil");
                setIsOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between",
                "rounded-3xl px-1 py-2.5",
                "text-sm font-bold text-foreground",
                "transition-colors hover:bg-surface-hover",
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center text-primary">
                  <User size={18} />
                </div>

                <div className="flex min-w-0 flex-col items-start leading-tight">
                  <span className="block max-w-35 truncate">
                    {userName}
                  </span>

                  <span className="text-[10px] font-medium text-foreground-muted">
                    Zobrazit profil
                  </span>
                </div>
              </div>

              <ChevronRight
                size={14}
                className="shrink-0 text-foreground-muted"
              />
            </button>
          </div>

          <div className="my-1 border-t border-border" />

          <div className="px-2 py-2">
            <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-foreground-disabled">
              Nastavení
            </p>

            <button
              type="button"
              onClick={() => {
                setTheme(isDark ? "light" : "dark");
              }}
              className={cn(
                "flex w-full items-center gap-3",
                "rounded-3xl px-3 py-2.5",
                "text-sm font-bold text-foreground",
                "transition-colors hover:bg-surface-hover",
              )}
            >
              {isDark ? (
                <Sun
                  size={18}
                  className="text-foreground-muted"
                />
              ) : (
                <Moon
                  size={18}
                  className="text-foreground-muted"
                />
              )}

              <span>
                {isDark
                  ? "Světlý režim"
                  : "Tmavý režim"}
              </span>
            </button>
          </div>

          <div className="my-1 border-t border-border" />

          <div className="px-2 py-2">
            <button
              type="button"
              onClick={handleSignOut}
              className={cn(
                "flex w-full items-center gap-3",
                "rounded-3xl px-3 py-2.5",
                "text-sm font-bold text-danger",
                "transition-colors",
                "hover:bg-danger-subtle",
              )}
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