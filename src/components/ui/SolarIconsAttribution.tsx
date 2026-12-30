import Attribution, { AttributionLink } from "@/components/ui/Attribution";

/**
 * Vykreslí uvedení autora a licence ikon kategorií.
 *
 * Licence CC BY 4.0 chce uvést autora, licenci i provedené změny.
 *
 * @param compact Zkrácený text pro sidebar a menu na mobilu, v sidebaru
 *   se vejde na dva řádky.
 */
export default function SolarIconsAttribution({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Attribution className={className}>
      Ikony{" "}
      <AttributionLink href="https://solar-icons.vercel.app/">
        Solar Icons
      </AttributionLink>{" "}
      od 480 Design, {!compact && "licencované pod "}
      <AttributionLink href="https://creativecommons.org/licenses/by/4.0/">
        {/* Pevné mezery, aby se název licence nezalomil. */}
        CC{"\u00a0"}BY{"\u00a0"}4.0
      </AttributionLink>
      {compact
        ? ", barvy upraveny."
        : ". Barvy ikon jsou upraveny podle palety aplikace."}
    </Attribution>
  );
}
