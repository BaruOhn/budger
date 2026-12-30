import Image from "next/image";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vysvětlí, že asistent není nastavený. Ukážeme to hned po otevření
 * stránky, ne až po odeslání otázky.
 */
export default function AssistantUnavailable() {
  return (
    <div className="mt-8 flex flex-col items-center text-center md:mt-12">
      <Image
        src="/images/budger_sad.png"
        alt=""
        width={1448}
        height={1086}
        priority
        className="h-auto w-40 md:w-48"
      />

      <h2 className={cn(TEXT.title, "mt-6 max-w-xl")}>
        Asistent zatím není zapnutý
      </h2>

      <p
        className={cn(
          TEXT.text,
          "mt-3 max-w-lg leading-relaxed text-foreground-muted",
        )}
      >
        Budger odpovídá pomocí jazykového modelu, který správce aplikace zatím
        nenastavil. Ostatní části aplikace fungují normálně a starší konverzace
        najdeš v Historii.
      </p>
    </div>
  );
}
