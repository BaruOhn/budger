import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí kartu Přehledu, která zatím nemá co ukázat: vysvětlí proč
 * a odkáže tam, kde se dá obsah doplnit.
 */
export default function DashboardEmptyCard({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <Card>
      <h2 className={TEXT.heading}>{title}</h2>

      <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
        {description}
      </p>

      <Link
        href={href}
        className={cn(
          TEXT.strong,
          "mt-4 inline-flex shrink-0 items-center gap-1 text-foreground-muted transition-colors hover:text-foreground",
          "focus-visible:rounded-small",
          FOCUS_RING.button,
        )}
      >
        {linkLabel}
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </Card>
  );
}
