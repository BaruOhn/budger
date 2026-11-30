import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PAGE_GUTTER_RIGHT } from "./page-gutter";

interface PageHeaderProps {
  title: string;

  // Prvek hned vedle nadpisu (např. výběr měsíce).
  titleAddon?: ReactNode;

  rightContent?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * Hlavička stránky: jen hlavní nadpis (bez malého nadpisu nad ním),
 * volitelně prvek vedle nadpisu a obsah vpravo.
 */
export default function PageHeader({
  title,
  titleAddon,
  rightContent,
  children,
  className,
}: PageHeaderProps) {
  return (
    // Nadpis je vlevo zarovnaný s obsahem, vpravo má tlačítka odsazená.
    <header className={cn("py-6 md:py-8", PAGE_GUTTER_RIGHT, className)}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="truncate text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {title}
          </h1>

          {titleAddon}
        </div>

        {rightContent && (
          <div className="flex shrink-0 items-center">{rightContent}</div>
        )}
      </div>

      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}
