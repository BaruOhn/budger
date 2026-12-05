import type { ButtonHTMLAttributes, ReactNode } from "react";

import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/*
 * Hlavní akce stránky jako tlačítka v řádku nadpisu (rozhodnutí 17).
 * Na úzkém displeji se tlačítka skryjí a místo nich je plovoucí „+“
 * (FloatingActionButton, jen na mobilu); jeho podobu upřesní FE-1.
 */
export function PageActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2">{children}</div>;
}

interface PageActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;

  // Hlavní akce je zvýrazněná, ostatní jsou vedlejší.
  variant?: "primary" | "secondary";

  /*
   * Akce, kterou plovoucí „+“ nenabízí (Upravit v detailu rozpočtu
   * a cíle): na úzkém displeji zůstane jako kulatá ikona místo skrytí.
   */
  iconOnlyOnMobile?: boolean;
}

export function PageActionButton({
  icon: Icon,
  variant = "primary",
  iconOnlyOnMobile = false,
  className,
  children,
  ...props
}: PageActionButtonProps) {
  return (
    <>
      <Button
        type="button"
        variant={variant}
        className={cn("hidden w-auto gap-2 px-5 md:inline-flex", className)}
        {...props}
      >
        <Icon size={17} aria-hidden="true" />
        {children}
      </Button>

      {iconOnlyOnMobile && typeof children === "string" && (
        <button
          type="button"
          aria-label={children}
          title={children}
          onClick={props.onClick}
          disabled={props.disabled}
          className={cn(
            "flex size-10 items-center justify-center rounded-full md:hidden",
            "bg-surface-subtle text-foreground-muted transition-colors",
            "hover:bg-primary-subtle hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <Icon size={16} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
