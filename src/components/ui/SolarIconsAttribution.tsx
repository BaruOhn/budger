import Attribution from "@/components/ui/Attribution";

/*
 * Ikony kategorií jsou pod licencí CC BY 4.0, která vyžaduje uvést
 * autora, licenci a provedené změny. Plné znění je v okně „O aplikaci“
 * (dostupné i ve sbaleném sidebaru), v patičce sidebaru zkrácené.
 */
const SOLAR_ICONS = {
  work: "Solar Icons",
  creator: "480 Design",
  workHref: "https://solar-icons.vercel.app/",
  license: "CC BY 4.0",
  licenseHref: "https://creativecommons.org/licenses/by/4.0/",
  changes: "Barvy ikon jsou upraveny podle palety aplikace.",
};

export default function SolarIconsAttribution({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Attribution
      {...SOLAR_ICONS}
      changes={compact ? "Barvy upraveny." : SOLAR_ICONS.changes}
      className={className}
    />
  );
}
