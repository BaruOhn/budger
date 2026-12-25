import Image from "next/image";

/**
 * Vykreslí Budgera vykukujícího zpoza nadpisu úvodní stránky.
 *
 * Výřez ukáže jen hlavu a tlapku, maska rozmaže jeho spodní okraj, aby
 * nebyl vidět ostrý řez. Vysunutí, občasné zhoupnutí a nadskočení po
 * najetí myší jsou na třech vrstvách, aby se animace nepřepisovaly.
 * Při omezení pohybu v systému Budger stojí.
 */
export default function MascotScene() {
  return (
    <span
      className="relative mx-auto block aspect-[1/0.62] w-[clamp(9rem,30svh,20rem)] overflow-hidden"
      style={{
        maskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, black 90%, transparent 100%)",
      }}
    >
      <span className="budger-mascot-peek block">
        <span className="budger-mascot-greet block">
          <span className="budger-mascot-hop block">
            <Image
              src="/images/budger_welcome.png"
              alt="Budger, finanční průvodce, mává na pozdrav"
              width={1254}
              height={1254}
              priority
              sizes="20rem"
              className="aspect-square w-full object-contain"
            />
          </span>
        </span>
      </span>
    </span>
  );
}
