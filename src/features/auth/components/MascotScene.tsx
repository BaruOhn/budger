import Image from "next/image";

/**
 * Vykreslí Budgera vykukujícího zpoza nadpisu úvodní stránky: rovně nad
 * jeho středem, spodní okraj výřezu sedí na horní hraně nadpisu.
 *
 * Vidět je jen horní část obrázku (hlava a mávající tlapka); výřez
 * (`overflow-hidden`) ořízne tělo a spodní okraj se jemně ztrácí
 * (maska), aby nebyl vidět ostrý řez.
 *
 * Pohyb má tři vrstvy, aby se animace nepřepisovaly: plynulé vysunutí
 * zpoza textu (až po nadpisu, popisu a tlačítkách) → občasné jemné
 * zhoupnutí → malé nadskočení při najetí myší. Při „omezit pohyb“ stojí.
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
