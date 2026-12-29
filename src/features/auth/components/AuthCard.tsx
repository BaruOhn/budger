import type { ReactNode } from "react";

import Card from "@/components/ui/Card";
import StandalonePage from "@/components/ui/StandalonePage";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí stránku pro obnovu hesla: uprostřed kartu s nadpisem,
 * formulářem nebo hláškou a odkazem dole.
 */
export default function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <StandalonePage>
      <Card padding="spacious" className="w-full max-w-md space-y-10">
        <div className="text-center">
          <h1 className={cn(TEXT.title, "text-foreground")}>{title}</h1>

          {description && (
            <p
              className={cn(
                TEXT.text,
                "mt-2 leading-relaxed text-foreground-muted",
              )}
            >
              {description}
            </p>
          )}
        </div>

        {children}

        <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
          {footer}
        </p>
      </Card>
    </StandalonePage>
  );
}
