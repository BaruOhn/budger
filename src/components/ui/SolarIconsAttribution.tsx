import Attribution from "@/components/ui/Attribution";

/*
 * Licence CC BY 4.0 ikon kategorií vyžaduje uvést autora, licenci
 * a provedené změny.
 */
const SOLAR_ICONS = {
  work: "Solar Icons",
  creator: "480 Design",
  workHref: "https://solar-icons.vercel.app/",
  license: "CC BY 4.0",
  licenseHref: "https://creativecommons.org/licenses/by/4.0/",
  changes: "Barvy ikon jsou upraveny podle palety aplikace.",
};

/**
 * Vykreslí uvedení autora a licence ikon kategorií.
 *
 * @param compact Zkrácený text pro patičku sidebaru.
 */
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
