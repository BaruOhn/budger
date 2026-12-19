import type { ReactNode } from "react";

import type { LucideIcon } from "lucide-react";

import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/*
 * Menší prázdný stav (rozhodnutí 19 – jednotné stavební prvky) pro
 * místo seznamu nebo obsah karty: volitelná ikona v kruhu, volitelný
 * nadpis, popis a volitelná akce. Celostránkový prázdný stav s jezevcem
 * je `BudgerEmptyState`; karty Přehledu mají jen jednu větu.
 */
interface EmptyStateProps {
  description: ReactNode;

  title?: string;

  icon?: LucideIcon;

  // Akce pod popisem (např. tlačítko „Zrušit filtry“).
  children?: ReactNode;

  /*
   * `subtle`: uvnitř karty nebo okna na šedém podkladu;
   * `card`: samostatně na místě seznamu jako karta (`Card`).
   */
  variant?: "subtle" | "card";

  // Zaoblení karty u varianty `card` (u pravého okraje stránky `bleed`).
  edge?: "full" | "bleed";

  className?: string;
}

export default function EmptyState({
  description,
  title,
  icon: Icon,
  children,
  variant = "subtle",
  edge = "bleed",
  className,
}: EmptyStateProps) {
  const content = (
    <>
      {Icon && (
        <span
          aria-hidden="true"
          className="mb-3 flex size-11 items-center justify-center rounded-inner bg-primary-subtle text-primary"
        >
          <Icon size={22} />
        </span>
      )}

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
