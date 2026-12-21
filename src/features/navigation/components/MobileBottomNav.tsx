"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { PRIMARY_NAV } from "../constants";
import { useWalletNav } from "../use-wallet-nav";

/**
 * Vykreslí spodní lištu na mobilu se stránkami pro práci s penězi.
 *
 */
export default function MobileBottomNav({
  walletId,
  assistantEnabled,
}: {
  walletId: string;
  assistantEnabled: boolean;
}) {
  const { hrefFor, isActive } = useWalletNav(walletId);

  const barItems = PRIMARY_NAV.filter(
    (item) => !item.requiresAssistant || assistantEnabled,
  );

  return (
    <nav
      aria-label="Hlavní navigace"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 md:hidden",
        "bg-surface shadow-bar",
        "pb-[env(safe-area-inset-bottom)]",
      )}
    >
      <ul className="flex h-16 items-stretch px-1">
        {barItems.map((item) => (
          <li key={item.name} className="min-w-0 flex-1">
            <Link
              href={hrefFor(item)}
              aria-current={isActive(item) ? "page" : undefined}
              className={tabClassName(isActive(item))}
            >
              <TabIcon icon={item.icon} isActive={isActive(item)} />

              <span className="max-w-full truncate px-0.5">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function tabClassName(isActive: boolean) {
  return cn(
    "flex h-full w-full flex-col items-center justify-center gap-1",
    TEXT.caption,
    "font-bold transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
    isActive ? "text-primary" : "text-foreground-muted hover:text-foreground",
  );
}

function TabIcon({
  icon: Icon,
  isActive,
}: {
  icon: LucideIcon;
  isActive: boolean;
}) {
  return (
    <span
      className={cn(
        "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
        isActive && "bg-primary-subtle",
      )}
    >
      <Icon size={21} aria-hidden="true" />
    </span>
  );
}
