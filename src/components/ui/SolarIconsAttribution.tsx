import Attribution, { AttributionLink } from "@/components/ui/Attribution";

/**
 * Vykreslí uvedení autora a licence ikon kategorií.
 *
 * Licence CC BY 4.0 chce uvést autora, licenci i provedené změny.
 *
 * @param compact Zkrácený text pro sidebar a menu na mobilu.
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
      od 480 Design, licencované pod{" "}
      <AttributionLink href="https://creativecommons.org/licenses/by/4.0/">
        CC BY 4.0
      </AttributionLink>
      .{" "}
      {compact
        ? "Barvy upraveny."
        : "Barvy ikon jsou upraveny podle palety aplikace."}
    </Attribution>
  );
}
