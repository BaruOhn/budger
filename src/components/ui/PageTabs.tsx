"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

export interface PageTab {
  href: string;
  label: string;
}

/**
 * Vykreslí záložky stránky jako odkazy na podstránky. Každá má vlastní adresu,
 * aby se načetla jen její data a fungovalo tlačítko Zpět.
 */
export default function PageTabs({
  tabs,
  label,
}: {
  tabs: PageTab[];

  // Popisek pro čtečky, např. „Sekce nastavení“.
  label: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="overflow-x-auto">
      <ul className="flex w-fit gap-1 rounded-full bg-surface-subtle p-1">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  TEXT.strong,
                  "block whitespace-nowrap rounded-full px-4 py-1.5 transition-colors",
                  FOCUS_RING.line,
                  isActive
                    ? "bg-surface text-foreground shadow-raised"
                    : "text-foreground-muted hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
