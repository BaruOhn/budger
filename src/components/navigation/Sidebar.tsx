"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, SunMoon, Wallet } from "lucide-react";
import { useTheme } from "next-themes";
import { PRIMARY_NAV, SETTINGS_GROUPS } from "@/constants/navigation";
import { NavAction, NavGroup, NavItem } from "@/types/navigation";
import LogoutButton from "@/components/shared/buttons/LogoutButton";
import { cn } from "@/lib/utils";

const itemBaseClassName =
  "group flex w-full items-center gap-3.5 rounded-xl px-4 text-left transition-all duration-200";

type SidebarItemVariant = "primary" | "secondary";

function getItemClassName(variant: SidebarItemVariant, isActive: boolean) {
  if (variant === "primary") {
    return cn(
      itemBaseClassName,
      "py-3 font-bold",
      isActive
        ? "bg-accent text-white hover:bg-accent/90 hover:text-white"
        : "text-foreground hover:bg-surface hover:text-accent"
    );
  }

  return cn(
    itemBaseClassName,
    "py-2.5",
    isActive
      ? "bg-primary text-foreground"
      : "text-foreground/70 hover:bg-surface hover:text-foreground"
  );
}

function getLabelClassName(variant: SidebarItemVariant, isActive: boolean) {
  if (variant === "primary") {
    return cn(
      "text-[16px] transition-all duration-200",
      isActive ? "text-current" : "group-hover:text-accent"
    );
  }

  return cn(
    "text-[14px] font-semibold transition-all duration-200",
    isActive ? "text-current" : "group-hover:text-accent"
  );
}

function getIconClassName(isActive: boolean) {
  return cn(
    "transition-all duration-200 group-hover:scale-110",
    isActive ? "text-current" : "group-hover:text-accent"
  );
}

function isItemActive(href: string, pathname: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarBrand() {
  return (
    <div className="mb-10 flex items-center gap-3 px-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-lg shadow-accent/20">
        <Wallet size={24} strokeWidth={2.5} />
      </div>

      <h1 className="text-2xl font-black tracking-tight text-foreground">
        Budger<span className="text-accent">.</span>
      </h1>
    </div>
  );
}

function SidebarItem({
  item,
  variant = "secondary",
  onAction,
  actionLabel,
  actionIcon,
  pathname,
}: {
  item: NavItem;
  variant?: SidebarItemVariant;
  onAction?: (action: NavAction) => void;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  pathname: string;
}) {
  const isActive = item.type === "link" ? isItemActive(item.href, pathname) : false;
  const className = getItemClassName(variant, isActive);
  const labelClassName = getLabelClassName(variant, isActive);
  const iconClassName = getIconClassName(isActive);
  const iconSize = variant === "primary" ? 22 : 18;

  if (item.type === "link") {
    return (
      <Link
        href={item.href}
        className={className}
        aria-current={isActive ? "page" : undefined}
      >
        <item.icon size={iconSize} className={iconClassName} />
        <span className={labelClassName}>{item.name}</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onAction?.(item.action)}
      className={className}
    >
      {actionIcon ? (
        <span
          className={cn(
            "flex h-5.5 w-5.5 items-center justify-center transition-all duration-200 group-hover:scale-110",
            isActive ? "text-current" : "group-hover:text-accent"
          )}
        >
          {actionIcon}
        </span>
      ) : (
        <item.icon size={iconSize} className={iconClassName} />
      )}

      <span className={labelClassName}>{actionLabel ?? item.name}</span>
    </button>
  );
}

function SidebarSection({
  group,
  onAction,
  themeToggleLabel,
  themeToggleIcon,
  pathname,
}: {
  group: NavGroup;
  onAction: (action: NavAction) => void;
  themeToggleLabel: string;
  themeToggleIcon: React.ReactNode;
  pathname: string;
}) {
  return (
    <div className="space-y-2.5">
      <h3 className="px-4 text-[11px] font-bold uppercase tracking-widest text-foreground/30">
        {group.title}
      </h3>

      <ul className="space-y-1">
        {group.items.map((item) => {
          const isThemeToggle =
            item.type === "action" && item.action === "toggle-theme";

          return (
            <li key={item.name}>
              <SidebarItem
                item={item}
                variant="secondary"
                onAction={onAction}
                actionLabel={isThemeToggle ? themeToggleLabel : undefined}
                actionIcon={isThemeToggle ? themeToggleIcon : undefined}
                pathname={pathname}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SidebarLogoutButton() {
  return (
    <div className="mt-auto border-t border-secondary pt-6">
      <LogoutButton />
    </div>
  );
}

const Sidebar = () => {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === "dark";

  const handleAction = (action: NavAction) => {
    switch (action) {
      case "toggle-theme":
        setTheme(isDark ? "light" : "dark");
        break;
    }
  };

  const themeToggleLabel = !mounted
    ? "Přepnout režim"
    : isDark
      ? "Světlý režim"
      : "Tmavý režim";

  const themeToggleIcon = !mounted ? (
    <SunMoon size={18} className="transition-all duration-200 group-hover:scale-110 group-hover:text-accent" />
  ) : isDark ? (
    <Sun size={18} className="transition-all duration-200 group-hover:scale-110 group-hover:text-accent" />
  ) : (
    <Moon size={18} className="transition-all duration-200 group-hover:scale-110 group-hover:text-accent" />
  );

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-72 flex-col overflow-y-auto bg-surface p-6">
      <SidebarBrand />

      <div className="flex flex-1 flex-col gap-8">
        <nav>
          <ul className="space-y-1">
            {PRIMARY_NAV.map((item) => (
              <li key={item.name}>
                <SidebarItem
                  item={item}
                  variant="primary"
                  onAction={handleAction}
                  pathname={pathname}
                />
              </li>
            ))}
          </ul>
        </nav>

        <hr className="mx-2 border-secondary" />

        <nav className="space-y-7 pb-6">
          {SETTINGS_GROUPS.map((group) => (
            <SidebarSection
              key={group.title}
              group={group}
              onAction={handleAction}
              themeToggleLabel={themeToggleLabel}
              themeToggleIcon={themeToggleIcon}
              pathname={pathname}
            />
          ))}
        </nav>
      </div>

      <SidebarLogoutButton />
    </aside>
  );
};

export default Sidebar;