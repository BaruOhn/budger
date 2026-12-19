import { cn } from "@/lib/utils";

import { TIP_SOURCES, TIP_SOURCES_SITE } from "../sources";
import { TEXT } from "@/components/ui/typography";

/*
 * Souhrnný zdroj tipů na Přehledu a průvodců (Rozpočty, Spoření) pro
 * okno „O aplikaci“. U jednotlivých tipů se zdroj neopakuje. Podmínky
 * ČNB pro převzetí obsahu: uvést ČNB jako zdroj a odkazy otevírat
 * v novém okně.
 */
export default function TipSourcesAttribution({
  className,
}: {
  className?: string;
}) {
  // Stejný vzhled odkazů jako u licence ikon (Attribution).
  const linkClassName = cn(
    "underline underline-offset-2",
    "transition-colors",
    "hover:text-foreground-muted",
    "focus-visible:rounded-small",
    "focus-visible:outline-none",
    "focus-visible:ring-2",
    "focus-visible:ring-focus-ring",
  );

  return (
    <p
      className={cn(
        TEXT.caption,
        "text-center leading-relaxed",
        "text-foreground-disabled",
        className,
      )}
    >
      Tipy a průvodci vycházejí z webu{" "}
      <a
        href={TIP_SOURCES_SITE.url}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        {TIP_SOURCES_SITE.label}
      </a>
      , který provozuje {TIP_SOURCES_SITE.publisher}:{" "}
      {TIP_SOURCES.map((source, index) => (
        <span key={source.url}>
          {index > 0 && ", "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            {source.page}
          </a>
        </span>
      ))}
      .<span className="sr-only"> Odkazy se otevřou v novém okně.</span>
    </p>
  );
}
