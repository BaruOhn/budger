import Attribution, { AttributionLink } from "@/components/ui/Attribution";

import { TIP_SOURCES, TIP_SOURCES_SITE } from "../sources";

/**
 * Vykreslí souhrnný zdroj tipů a průvodců pro okno „O aplikaci“.
 *
 * Podmínky ČNB pro převzetí obsahu chtějí uvést ČNB jako zdroj a odkazy
 * otevírat v novém okně.
 */
export default function TipSourcesAttribution({
  className,
}: {
  className?: string;
}) {
  return (
    <Attribution className={className}>
      Tipy a průvodci vycházejí z webu{" "}
      <AttributionLink href={TIP_SOURCES_SITE.url}>
        {TIP_SOURCES_SITE.label}
      </AttributionLink>
      , který provozuje {TIP_SOURCES_SITE.publisher}:{" "}
      {TIP_SOURCES.map((source, index) => (
        <span key={source.url}>
          {index > 0 && ", "}
          <AttributionLink href={source.url}>{source.page}</AttributionLink>
        </span>
      ))}
      .<span className="sr-only"> Odkazy se otevřou v novém okně.</span>
    </Attribution>
  );
}
