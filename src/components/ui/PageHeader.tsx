import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  label: string;
  title: string;
  rightContent?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export default function PageHeader({
  label,
  title,
  rightContent,
  children,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "px-0 py-6 md:pl-2 md:pr-4 md:py-8",
        className,
      )}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            {label}
          </p>

          <h1 className="truncate text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {title}
          </h1>
        </div>

        {rightContent && (
          <div className="flex shrink-0 items-center">
            {rightContent}
          </div>
        )}
      </div>

      {children && (
        <div className="mt-6">
          {children}
        </div>
      )}
    </header>
  );
}