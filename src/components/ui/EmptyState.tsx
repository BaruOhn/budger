import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import Card from "@/components/ui/Card";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface EmptyStateProps {
  description: ReactNode;

  title?: string;

  icon?: LucideIcon;

  // Akce pod popisem (např. tlačítko „Zrušit filtry“).
  children?: ReactNode;

  // `subtle` uvnitř karty nebo okna, `card` samostatně na místě seznamu.
  variant?: "subtle" | "card";

  edge?: "full" | "bleed";

  className?: string;
}

/**
 * Vykreslí prázdný stav na místě seznamu nebo v kartě. Celostránkový s jezevcem
 * je `BudgerEmptyState`.
 */
export default function EmptyState({
  description,
  title,
  icon,
  children,
  variant = "subtle",
  edge = "bleed",
  className,
}: EmptyStateProps) {
  const content = (
    <>
      {icon && <IconTile icon={icon} iconSize={22} className="mb-3 size-11" />}

      {title && <p className={cn(TEXT.heading, "text-foreground")}>{title}</p>}

      <p
        className={cn(
          TEXT.text,
          "max-w-md leading-relaxed text-foreground-muted",
          title && "mt-1",
        )}
      >
        {description}
      </p>

      {children && <div className="mt-5">{children}</div>}
    </>
  );

  const layout = "flex flex-col items-center justify-center text-center";

  if (variant === "card") {
    return (
      <Card
        as="div"
        edge={edge}
        padding="none"
        className={cn(layout, "px-5 py-10", className)}
      >
        {content}
      </Card>
    );
  }

  return (
    <div
      className={cn(
        layout,
        "rounded-surface bg-surface-subtle px-5 py-10",
        className,
      )}
    >
      {content}
    </div>
  );
}
