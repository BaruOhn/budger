import Image from "next/image";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Jezevec na skvrně `brand-backdrop` – bez ní logo na světlém podkladu
 * splývá. Stejný v menu (`Brand`) i u „Budger přemýšlí…“ v Asistentovi.
 */
export function BrandMark({
  className,
  imageClassName,
  decorative = false,
}: {
  // Velikost obalu (skvrna se mu přizpůsobí).
  className?: string;
  // Šířka obrázku.
  imageClassName?: string;
  // Jen ozdoba vedle textu – bez popisu pro čtečky.
  decorative?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[92%] -translate-x-1/2 -translate-y-1/2 rotate-[-7deg] rounded-[45%_55%_48%_52%/55%_44%_56%_45%] bg-brand-backdrop"
      />
      <Image
        src="/images/budger_logo.png"
        alt={decorative ? "" : "Budger logo"}
        width={80}
        height={80}
        priority={!decorative}
        className={cn("relative z-10 h-auto object-contain", imageClassName)}
      />
    </div>
  );
}

/*
 * Ve sbaleném sidebaru se ukazuje jen logo bez názvu: `compact`, nebo
 * `nameClassName` (např. `sidebar-compact:hidden`, když o sbalení
 * rozhoduje CSS – FE-1).
 */
export default function Brand({
  compact = false,
  nameClassName,
}: {
  compact?: boolean;
  nameClassName?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className="size-12" imageClassName="w-8 md:w-12" />

      {!compact && (
        <span
          className={cn(
            TEXT.title,
            "tracking-tighter text-foreground",
            nameClassName,
          )}
        >
          Budger
          <span className="text-primary">.</span>
        </span>
      )}
    </div>
  );
}
