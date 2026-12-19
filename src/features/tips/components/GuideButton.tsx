"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

import Image, { getImageProps } from "next/image";

import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

import type { Guide } from "../guides";
import { TEXT } from "@/components/ui/typography";

/*
 * Rozměry a `sizes` obrázku v okně průvodce. Sdílí je komponenta
 * `Image` i přednačtení – jen se stejnými hodnotami vygeneruje Next
 * stejné adresy (`/_next/image?…&w=…`) a prohlížeč použije mezipaměť.
 * 1448 × 1086 jsou rozměry dodaných obrázků (4:3).
 */
const GUIDE_IMAGE_PROPS = {
  width: 1448,
  height: 1086,
  sizes: "(max-width: 600px) 100vw, 500px",
} as const;

// Průvodci, jejichž obrázky už se stahují – přednačítá se jen jednou.
const preloadedGuides = new Set<Guide["id"]>();

/**
 * Stáhne obrázky průvodce do mezipaměti prohlížeče dřív, než se okno
 * otevře. `getImageProps` vrátí stejné `srcSet` jako komponenta `Image`
 * a skrytý `window.Image` si z něj vybere stejnou velikost jako okno.
 * (Na rozdíl od `<link rel="preload">` nehlásí konzole varování, když
 * se okno nakonec neotevře.)
 */
function preloadGuideImages(guide: Guide) {
  if (preloadedGuides.has(guide.id)) {
    return;
  }

  preloadedGuides.add(guide.id);

  for (const slide of guide.slides) {
    const { props } = getImageProps({
      ...GUIDE_IMAGE_PROPS,
      src: slide.image.src,
      alt: "",
    });
    const image = new window.Image();

    // `sizes` musí být nastavené před `srcset`, jinak prohlížeč
    // vybere velikost podle celé šířky okna.
    image.sizes = props.sizes ?? "";
    image.srcset = props.srcSet ?? "";
    image.src = props.src;
  }
}

// Akce do aplikace na posledním okně průvodce (např. „Vytvořit rozpočet“).
export interface GuideAction {
  label: string;
  onClick: () => void;
}

/**
 * Žárovka v hlavičce stránky (NEW-7, rozhodnutí 30): kulatá ikona
 * vlevo od tlačítek akcí. Otevře průvodce – carousel oken s obrázkem
 * Budgera a krátkým textem (zdroje jsou souhrnně v okně „O aplikaci“).
 *
 * Na rozdíl od tlačítek akcí (`PageActionButton`) se na mobilu
 * neskrývá – průvodce plovoucí „+“ nenahrazuje.
 */
export function GuideButton({
  guide,
  action,
}: {
  guide: Guide;
  action?: GuideAction;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Obrázky se začnou stahovat už při najetí myší / dotyku / fokusu
  // na žárovku – do otevření okna jsou většinou v mezipaměti.
  const preload = () => preloadGuideImages(guide);

  return (
    <>
      <button
        type="button"
        onPointerEnter={preload}
        onPointerDown={preload}
        onFocus={preload}
        onClick={() => setIsOpen(true)}
        aria-label={guide.title}
        title={guide.title}
        className="
          flex size-12 shrink-0 items-center justify-center
          rounded-full bg-info-subtle text-info
          transition-[background-color,transform]
          hover:bg-info-subtle/70
          active:scale-95
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring
        "
      >
        <Lightbulb size={20} aria-hidden="true" />
      </button>

      {/* Okno se při každém otevření vytvoří znovu – začíná prvním oknem. */}
      {isOpen && (
        <GuideModal
          guide={guide}
          action={action}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function GuideModal({
  guide,
  action,
  onClose,
}: {
  guide: Guide;
  action?: GuideAction;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);

  const slides = guide.slides;
  const slide = slides[index];
  const isFirst = index === 0;
  const isLast = index === slides.length - 1;

  const goTo = (next: number) =>
    setIndex(Math.min(Math.max(next, 0), slides.length - 1));

  // Šipky vlevo / vpravo listují okny (mimo odkazy a tlačítka to nevadí).
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    }
  };

  // Bez akce do aplikace se průvodce zavírá křížkem jako každé okno.
  const finish = () => {
    onClose();
    action?.onClick();
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={guide.title}
      size="md"
      footer={
        <div className="flex flex-col gap-4">
          {/*
           * Jeden úzký řádek: šipka – tečky – šipka. Šipky mají stejný
           * kulatý styl jako křížek v hlavičce okna. Na prvním / posledním
           * okně je příslušná šipka jen neviditelná, aby tečky neposkočily.
           */}
          <div className="flex items-center justify-center gap-4">
            <ArrowButton
              label="Předchozí okno"
              hidden={isFirst}
              onClick={() => goTo(index - 1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </ArrowButton>

            {/* Tečky průběhu – zároveň přechod na libovolné okno. */}
            <div className="flex items-center gap-2">
              {slides.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(itemIndex)}
                  aria-label={`Okno ${itemIndex + 1}: ${item.title}`}
                  aria-current={itemIndex === index ? "step" : undefined}
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    itemIndex === index
                      ? "w-6 bg-primary"
                      : "w-2 bg-border hover:bg-foreground-muted",
                  )}
                />
              ))}
            </div>

            <ArrowButton
              label="Další okno"
              hidden={isLast}
              onClick={() => goTo(index + 1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </ArrowButton>
          </div>

          {/* Jediné hlavní tlačítko – jen na posledním okně. */}
          {isLast && action && (
            <Button variant="primary" onClick={finish} className="h-12 w-full">
              {action.label}
            </Button>
          )}
        </div>
      }
    >
      <div
        onKeyDown={handleKeyDown}
        role="group"
        aria-roledescription="okno průvodce"
        aria-label={`${index + 1} z ${slides.length}: ${slide.title}`}
        className="flex flex-col items-center text-center"
      >
        {/*
         * Obrázek Budgera přes celou šířku okna v poměru 4:3 (jako
         * dodané obrázky) na podkladu jako u prázdných stavů. Výška je
         * omezená, aby se okno vešlo i na nižší obrazovku notebooku.
         */}
        <div className="relative mb-5 flex aspect-[4/3] max-h-[40vh] w-full items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-x-[8%] inset-y-[4%] rotate-[-3deg] rounded-[45%_55%_48%_52%/55%_44%_56%_45%] bg-secondary-subtle"
          />
          {/*
           * Obrázky všech oken jsou v okně najednou, přes sebe, a vidět je
           * jen ten aktuální. Načtou se hned při otevření (`eager`), takže
           * přechod na další okno je okamžitý.
           */}
          {slides.map((item, itemIndex) => {
            const isCurrent = itemIndex === index;

            return (
              <Image
                key={item.id}
                {...GUIDE_IMAGE_PROPS}
                src={item.image.src}
                alt={isCurrent ? item.image.alt : ""}
                aria-hidden={!isCurrent}
                loading="eager"
                className={cn(
                  "absolute inset-0 z-10 size-full object-contain transition-opacity duration-200",
                  isCurrent ? "opacity-100" : "opacity-0",
                )}
              />
            );
          })}
        </div>

        {/*
         * Texty všech oken leží v jedné buňce mřížky přes sebe a vidět
         * je jen ten aktuální (`invisible` drží místo, ale skryje text
         * i před čtečkou). Výška textu je tak vždy podle nejdelšího okna
         * a okno průvodce při listování nemění výšku – šipky v patičce
         * zůstávají na stejném místě pod kurzorem.
         *
         * Čtečka oznámí nový obsah po přechodu na další okno.
         */}
        <div aria-live="polite" className="grid w-full">
          {slides.map((item, itemIndex) => (
            <div
              key={item.id}
              className={cn(
                "col-start-1 row-start-1 flex flex-col items-center gap-3",
                itemIndex !== index && "invisible",
              )}
            >
              <h3 className={cn(TEXT.heading, "leading-tight text-foreground")}>
                {item.title}
              </h3>

              {item.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="max-w-md leading-relaxed text-foreground-muted"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// Kulatá šipka v patičce průvodce – stejný vzhled jako křížek okna.
function ArrowButton({
  label,
  hidden,
  onClick,
  children,
}: {
  label: string;
  hidden: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={hidden}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center",
        "rounded-full bg-surface-subtle text-foreground-muted",
        "transition-[background-color,color,transform]",
        "hover:bg-surface-hover hover:text-foreground",
        "active:scale-95",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus-ring/20",
        hidden && "invisible",
      )}
    >
      {children}
    </button>
  );
}
