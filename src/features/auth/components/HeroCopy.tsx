import type { CSSProperties } from "react";

import { Button } from "@/components/ui/Button";
import { ArrowRight } from "lucide-react";

import MascotScene from "./MascotScene";

// Česká obdoba „A fun and simple way to track your finances“.
const HEADLINE = "Zábavný a jednoduchý způsob, jak sledovat finance.";

/*
 * Nadpis po řádcích a slovech (řádky jsou pevné od sm). Slova
 * s `accent` jsou v barvě značky.
 */
const HEADLINE_LINES: { text: string; accent?: boolean }[][] = [
  [{ text: "Zábavný" }, { text: "a" }],
  [{ text: "jednoduchý" }, { text: "způsob," }],
  [
    { text: "jak" },
    { text: "sledovat", accent: true },
    { text: "finance.", accent: true },
  ],
];

// Slova s pořadím ve vlně (--i) napříč řádky.
const HEADLINE_WORDS = HEADLINE_LINES.map((line, lineIndex) =>
  line.map((word, wordInLine) => ({
    ...word,
    index:
      HEADLINE_LINES.slice(0, lineIndex).reduce(
        (count, previous) => count + previous.length,
        0,
      ) + wordInLine,
  })),
);

/*
 * Pořadí animace (stejný princip jako na bohnoutkova.com): slova
 * nadpisu vyjedou zespodu ve vlně (každé o 70 ms později), pak popis
 * a tlačítka (`budger-rise`, krok 90 ms). Budger vyskočí poslední –
 * jeho zpoždění je v `.budger-mascot-peek` (globals.css).
 */
const HEADLINE_BASE_DELAY = "150ms";

// Indexy pro `--i`: popis a tlačítka navazují na konec nadpisu.
const PARAGRAPH_STEP = 6;
const BUTTONS_STEP = 7;

/**
 * Obsah úvodní stránky uprostřed: Budger vykukující zpoza nadpisu,
 * nadpis, popis a tlačítka.
 *
 * Svislé mezery používají jednotku svh (výška obrazovky), aby se
 * celá sekce vešla na jednu obrazovku i na nižších displejích.
 */
export default function HeroCopy({
  onRegister,
  onLogin,
}: {
  onRegister: () => void;
  onLogin: () => void;
}) {
  return (
    <section className="flex flex-col items-center text-center">
      <MascotScene />

      <h1 className="max-w-[18ch] text-balance text-[clamp(2.75rem,min(4.5vw+1.5rem,9svh),5.5rem)] font-black leading-[1.02] tracking-[-0.045em] text-foreground sm:max-w-none">
        {/* Čtečka přečte celou větu, rozdělená slova jsou jen pro oko. */}
        <span className="sr-only">{HEADLINE}</span>

        <span aria-hidden="true">
          {HEADLINE_WORDS.map((line, lineIndex) => (
            <span key={lineIndex}>
              {lineIndex > 0 && <br className="hidden sm:inline" />}

              {line.map(({ text, accent, index }) => {
                const style = {
                  "--i": index,
                  "--base": HEADLINE_BASE_DELAY,
                } as CSSProperties;

                return (
                  <span key={text}>
                    {/*
                     * Okno slova: overflow-hidden schová slovo pod
                     * řádkem; pb/mb nechá místo pro háčky a ocásky
                     * písmen (ý, j), aniž by se změnila výška řádku.
                     * px/mx dělá totéž do stran: záporné prostrkání
                     * (tracking) zkracuje box slova o kus posledního
                     * písmene, které by okno jinak uřízlo („,“ „.“).
                     */}
                    <span className="-mx-[0.08em] mb-[-0.14em] inline-block overflow-hidden px-[0.08em] pb-[0.14em] align-bottom">
                      <span
                        className={`budger-unmask inline-block${accent ? " text-primary" : ""}`}
                        style={style}
                      >
                        {text}
                      </span>
                    </span>{" "}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      </h1>

      <p
        className="budger-rise mt-[clamp(1.25rem,3.5svh,2rem)] max-w-xl text-sm font-semibold leading-relaxed text-foreground-muted sm:text-base md:text-lg"
        style={{ "--i": PARAGRAPH_STEP } as CSSProperties}
      >
        Měj transakce, rozpočty, spoření i pravidelné platby na jednom místě.
        Budger ti ukáže souvislosti, pomůže naplánovat další krok a poradí, když
        si nebudeš vědět rady.
      </p>

      {/*
       * Tlačítka na mobilu pod sebou přes celou šířku (hlavní nahoře),
       * od sm vedle sebe.
       */}
      <div
        className="budger-rise mt-[clamp(1.5rem,4.5svh,2.5rem)] flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center"
        style={{ "--i": BUTTONS_STEP } as CSSProperties}
      >
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={onRegister}
          className="group h-12 w-full px-5 sm:h-14 sm:w-auto sm:px-7"
        >
          Vytvořit účet
          <ArrowRight
            size={19}
            className="ml-2 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={onLogin}
          className="h-12 w-full px-5 sm:h-14 sm:w-auto sm:px-7"
        >
          Přihlásit se
        </Button>
      </div>
    </section>
  );
}
