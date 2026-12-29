"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image, { getImageProps } from "next/image";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type { Guide } from "../guides";

/*
 * Rozměry a `sizes` sdílí komponenta `Image` i přednačtení. Jen se
 * stejnými hodnotami vygeneruje Next stejné adresy obrázků a prohlížeč
 * použije mezipaměť. 1448 × 1086 jsou rozměry dodaných obrázků.
 */
const GUIDE_IMAGE_PROPS = {
  width: 1448,
  height: 1086,
  sizes: "(max-width: 600px) 100vw, 500px",
} as const;

// O kolik oken posune šipka na klávesnici.
const ARROW_KEY_STEPS: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
};

// Obrázky každého průvodce přednačteme jen jednou.
const preloadedGuides = new Set<Guide["id"]>();

/*
 * Stáhne obrázky průvodce do mezipaměti dřív, než se okno otevře.
 * Skrytý `window.Image` si ze stejného `srcSet` vybere stejnou velikost
 * jako okno. Na rozdíl od `<link rel="preload">` nehlásí konzole
 * varování, když se okno nakonec neotevře.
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

    // `sizes` nastavíme před `srcset`, jinak by velikost určila celá šířka okna.
    image.sizes = props.sizes ?? "";
    image.srcset = props.srcSet ?? "";
    image.src = props.src;
  }
}

// Akce na posledním okně průvodce, např. „Vytvořit rozpočet“.
export interface GuideAction {
  label: string;
  onClick: () => void;
}

/**
 * Vykreslí žárovku v hlavičce stránky, která otevře průvodce: okna
 * s obrázkem Budgera a krátkým textem.
 *
 * Na rozdíl od tlačítek akcí ji na mobilu neskrýváme, plovoucí „+“
 * průvodce nenahrazuje.
 */
export default function GuideButton({
  guide,
  action,
}: {
  guide: Guide;
  action?: GuideAction;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Obrázky stahujeme už při najetí, dotyku nebo fokusu, aby byly včas připravené.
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
        className={cn(
          "flex size-12 shrink-0 items-center justify-center",
          "rounded-full bg-info-subtle text-info",
          "transition-[background-color,transform]",
          "hover:bg-info-subtle/70 active:scale-95",
          FOCUS_RING.button,
        )}
      >
        <Lightbulb size={20} aria-hidden="true" />
      </button>

      {/* Okno vytvoříme při každém otevření znovu, aby začínalo prvním oknem. */}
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
  const dotsRef = useRef<HTMLDivElement>(null);
  const slides = guide.slides;
  const slide = slides[index];
  const isFirst = index === 0;
  const isLast = index === slides.length - 1;

  /*
   * Šipky na klávesnici listují okny, v okně nejsou pole, kterým by to
   * vadilo. Posloucháme celý dokument, protože fokus bývá v patičce a na
   * krajním okně zmizí i s tlačítkem šipky.
   */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const step = ARROW_KEY_STEPS[event.key];

      // Zkratky prohlížeče, např. Alt + šipka pro návrat zpět, necháme být.
      if (!step || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      event.preventDefault();

      const next = index + step;

      if (next < 0 || next >= slides.length) {
        return;
      }

      setIndex(next);

      // Fokus na tečce posuneme s oknem, jinak by obrys zůstal na předchozí.
      const dots = Array.from(
        dotsRef.current?.querySelectorAll("button") ?? [],
      );

      if (dots.some((dot) => dot === document.activeElement)) {
        dots[next].focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [index, slides.length]);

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
          {/* Krajní šipku jen zneviditelníme, aby tečky neposkočily. */}
          <div className="flex items-center justify-center gap-4">
            <ArrowButton
              label="Předchozí okno"
              hidden={isFirst}
              onClick={() => setIndex(index - 1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </ArrowButton>

            {/* Tečky ukazují průběh a zároveň přeskočí na libovolné okno. */}
            <div ref={dotsRef} className="flex items-center gap-2">
              {slides.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(itemIndex)}
                  aria-label={`Okno ${itemIndex + 1}: ${item.title}`}
                  aria-current={itemIndex === index ? "step" : undefined}
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color]",
                    FOCUS_RING.button,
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
              onClick={() => setIndex(index + 1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </ArrowButton>
          </div>

          {/* Bez akce průvodce zavře křížek jako každé okno. */}
          {isLast && action && (
            <Button variant="primary" onClick={finish} className="h-12 w-full">
              {action.label}
            </Button>
          )}
        </div>
      }
    >
      <div
        role="group"
        aria-roledescription="okno průvodce"
        aria-label={`${index + 1} z ${slides.length}: ${slide.title}`}
        className="flex flex-col items-center text-center"
      >
        {/* Výšku obrázku omezíme, aby se okno vešlo i na nižší obrazovku. */}
        <div className="relative mb-5 flex aspect-[4/3] max-h-[40vh] w-full items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-x-[8%] inset-y-[4%] rotate-[-3deg] rounded-blob bg-secondary-subtle"
          />
          {/*
           * Obrázky všech oken leží přes sebe a vidět je jen aktuální.
           * Načteme je hned při otevření (`eager`), přechod je tak okamžitý.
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
         * Texty všech oken leží v jedné buňce mřížky přes sebe, `invisible`
         * drží místo a skryje je i čtečce. Okno tak při listování nemění
         * výšku a šipky zůstávají pod kurzorem.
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
                  className={cn(
                    TEXT.text,
                    "max-w-md leading-relaxed text-foreground-muted",
                  )}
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

// Šipka má stejný kulatý styl jako křížek v hlavičce okna.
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
        FOCUS_RING.button,
        hidden && "invisible",
      )}
    >
      {children}
    </button>
  );
}
