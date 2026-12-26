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
