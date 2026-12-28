import Image from "next/image";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Vykreslí jezevce na skvrně `brand-backdrop`; bez ní by logo na světlém
 * podkladu splývalo.
 */
export function BrandMark({
  className,
  backdropClassName,
  imageClassName,
  decorative = false,
}: {
  // Velikost obalu, skvrna se jí přizpůsobí.
  className?: string;
  // Jiná barva skvrny.
  backdropClassName?: string;
  imageClassName?: string;
  // Ozdoba vedle textu, čtečka ji přeskočí.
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
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[92%] -translate-x-1/2 -translate-y-1/2 rotate-[-7deg] rounded-blob bg-brand-backdrop",
          backdropClassName,
        )}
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

/**
 * Vykreslí logo s názvem „Budger.“.
 *
 * @param compact Jen logo bez názvu.
 * @param nameClassName Např. `sidebar-compact:hidden`, když o sbalení
 *   rozhoduje CSS.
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
