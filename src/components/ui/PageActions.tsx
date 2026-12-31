import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

// Akce stránky v řádku nadpisu; na mobilu je místo nich plovoucí „+“.
export function PageActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2">{children}</div>;
}

interface PageActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;

  variant?: "primary" | "secondary";

  /*
   * Akce, kterou plovoucí „+“ nenabízí (Upravit); na mobilu zůstane
   * jako kulatá ikona.
   */
  iconOnlyOnMobile?: boolean;

  /*
   * Na tabletu na výšku schová text, aby vedle více akcí zbylo místo
   * na nadpis.
   */
  iconOnlyOnTablet?: boolean;
}

export function PageActionButton({
  icon: Icon,
  variant = "primary",
  iconOnlyOnMobile = false,
  iconOnlyOnTablet = false,
  className,
  children,
  ...props
}: PageActionButtonProps) {
  return (
    <>
      <Button
        type="button"
        variant={variant}
        title={
          iconOnlyOnTablet && typeof children === "string"
            ? children
            : undefined
        }
        className={cn(
          "hidden w-auto gap-2 px-5 md:inline-flex",
          iconOnlyOnTablet && "md:max-lg:w-12 md:max-lg:px-0",
          className,
        )}
        {...props}
      >
        <Icon size={17} aria-hidden="true" />
        {/* Čtečka text přečte, i když je vidět jen ikona. */}
        <span className={cn(iconOnlyOnTablet && "md:max-lg:sr-only")}>
          {children}
        </span>
      </Button>

      {iconOnlyOnMobile && typeof children === "string" && (
        <Button
          type="button"
          variant="iconSubtle"
          aria-label={children}
          title={children}
          onClick={props.onClick}
          disabled={props.disabled}
          className="md:hidden"
        >
          <Icon size={16} aria-hidden="true" />
        </Button>
      )}
    </>
  );
}
