"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Wallet, ChevronLeft, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/shared/lib/utils";
import { PRIMARY_NAV, SETTINGS_GROUPS } from "@/features/navigation/constants";

export const Sidebar = () => {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  return (
    <aside className="flex h-full w-80 flex-col bg-surface p-6 border-r border-border/20">
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-lg shadow-accent/20">
          <Wallet size={24} strokeWidth={2.5} />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          Budger<span className="text-accent">.</span>
        </h1>
      </div>

      <Link
        href="/penezenky"
        className="group mb-8 flex items-center gap-3 px-2 text-sm font-bold text-foreground-muted transition-colors hover:text-accent"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary transition-colors group-hover:bg-accent group-hover:text-white">
          <ChevronLeft size={18} />
        </div>
        Zpět na peněženky
      </Link>

      <div className="flex flex-1 flex-col gap-8 overflow-y-auto">
        <nav aria-label="Hlavní navigace">
          <ul className="space-y-0.5">
            {PRIMARY_NAV.map((item) => {
              if (item.type !== "link") return null;
              return (
                <li key={item.name}>
                  <SidebarLink
                    item={item}
                    isActive={isItemActive(item.href, pathname)}
                  />
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Nastavení a Logout */}
        <div className="space-y-8">
          {SETTINGS_GROUPS.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3 className="px-4 text-[11px] font-bold uppercase tracking-widest text-foreground-muted/60">
                {group.title}
              </h3>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  if (item.type === "action") {
                    return (
                      <li key={item.name}>
                        <SidebarActionButton
                          icon={!mounted ? Moon : (isDark ? Sun : Moon)}
                          label={!mounted ? "Režim" : (isDark ? "Světlý režim" : "Tmavý režim")}
                          onClick={toggleTheme}
                        />
                      </li>
                    );
                  }
                  return (
                    <li key={item.name}>
                      <SidebarLink
                        item={item}
                        variant="secondary"
                        isActive={isItemActive(item.href, pathname)}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};

import { NavItem } from "../types";
type NavLinkItem = Extract<NavItem, { type: "link" }>;

function SidebarLink({
  item,
  variant = "primary",
  isActive
}: {
  item: NavLinkItem,
  variant?: "primary" | "secondary",
  isActive: boolean
}) {
  const isPrimary = variant === "primary";

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-3.5 rounded-xl px-4 transition-all duration-200",
        isPrimary ? "py-3 font-bold" : "py-2.5 text-sm font-semibold",
        isActive
          ? (isPrimary ? "bg-accent text-foreground shadow-md" : "bg-primary text-foreground")
          : "text-foreground hover:bg-surface-hover"
      )}
    >
      <item.icon size={isPrimary ? 22 : 18} className={cn("transition-transform group-hover:scale-110", isActive ? "" : "text-foreground")} />
      <span>{item.name}</span>
    </Link>
  );
}

function SidebarActionButton({
  icon: Icon,
  label,
  onClick
}: {
  icon: any;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-surface-hover hover:text-foreground"
    >
      {/* Používáme Icon jako komponentu */}
      <Icon
        size={18}
        className="transition-transform group-hover:scale-110"
      />
      <span>{label}</span>
    </button>
  );
}

function isItemActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}