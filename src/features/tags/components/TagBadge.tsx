import type { CSSProperties } from "react";

import { TEXT } from "@/components/ui/typography";
import { displayColor } from "@/lib/display-color";
import { cn } from "@/lib/utils";

type TagBadgeSize = "xs" | "sm" | "md";

interface TagBadgeProps {
  label: string;
  color: string;
  // `xs` je pro přiřazené štítky v řádku importu.
  size?: TagBadgeSize;
  archived?: boolean;
  className?: string;
}

/*
 * V pixelech zadáváme jen výšku a poloměr dírky. Šířku špičky a zaoblení
 * rohů odvozujeme z výšky, takže tvar je ve všech velikostech stejný.
 */
const SIZES: Record<
  TagBadgeSize,
  { height: number; hole: number; text: string; padding: string }
> = {
  xs: {
    height: 20,
    hole: 2.25,
    text: TEXT.captionStrong,
    padding: "pl-0.5 pr-2",
  },
  sm: { height: 28, hole: 3, text: TEXT.captionStrong, padding: "pl-1 pr-3" },
  md: { height: 36, hole: 3.75, text: TEXT.strong, padding: "pl-1.5 pr-4" },
};

/*
 * Tvar počítáme v jednotkách, výška štítku je 20. Levý konec tvoří dvě
 * zkosení pod 45°, která se sbíhají do hrotu jako u cenovky na oblečení.
 */
const UNITS = 20;
const CORNER = 3;

// Hrot uprostřed výšky: zkosení sahá do poloviny výšky (45°).
const CHAMFER = UNITS / 2;

const HOLE_X = 7.5;

/*
 * Aby všechny rohy působily stejně oble, začíná zaoblení u každého rohu
 * `CORNER` jednotek od vrcholu. Poloměr je pak tečná vzdálenost děleno
 * tangentou poloviny vnějšího úhlu: u pravého rohu `CORNER`, u tupého
 * přechodu (135°) asi 2,4 · `CORNER`, jinak by vypadal skoro ostře.
 */
const SHOULDER_TANGENT = CORNER;
const SHOULDER_RADIUS = CORNER / Math.tan(Math.PI / 8);
const APEX_TANGENT = CORNER;

// Kde končí zaoblení horního rohu a začíná rovná hrana (tělo štítku).
const TIP_WIDTH = CHAMFER + SHOULDER_TANGENT;

// Cesta jde o 1 jednotku pod tělo, aby mezi nimi nebyla světlá spára.
const OVERLAP = 1;

/*
 * Obrys levého konce: horní hrana, zaoblený přechod, šikmá hrana,
 * zaoblený hrot, šikmá hrana, zaoblený přechod, spodní hrana. Body
 * oblouků leží na hranách v tečné vzdálenosti od vrcholů.
 */
function buildTipPath(): string {
  const r = CORNER;
  const c = CHAMFER;
  const mid = UNITS / 2;
  const shoulder = SHOULDER_TANGENT / Math.SQRT2;
  const apex = APEX_TANGENT / Math.SQRT2;
  const right = TIP_WIDTH + OVERLAP;
  const n = (value: number) => Number(value.toFixed(3));
  const R = SHOULDER_RADIUS;
  const arc = (radius: number, x: number, y: number) =>
    `A${n(radius)} ${n(radius)} 0 0 0 ${n(x)} ${n(y)}`;

  return [
    `M${n(right)} 0`,
    `H${n(TIP_WIDTH)}`,
    arc(R, c - shoulder, shoulder),
    `L${n(apex)} ${n(mid - apex)}`,
    arc(r, apex, mid + apex),
    `L${n(c - shoulder)} ${n(UNITS - shoulder)}`,
    arc(R, TIP_WIDTH, UNITS),
    `H${n(right)}Z`,
  ].join("");
}

/*
 * Fokus zvýrazníme stínem přes `drop-shadow`, který kopíruje tvar visačky
 * včetně špičky i dírky; běžný `ring` by byl obdélník.
 */
export const TAG_FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:[filter:drop-shadow(0_0_1px_var(--focus-ring))_drop-shadow(0_0_1px_var(--focus-ring))_drop-shadow(0_0_1px_var(--focus-ring))]";

const TIP_PATH = buildTipPath();

/**
 * Vykreslí štítek jako visačku na oblečení: vlevo špička s dírkou, tělo
 * v barvě štítku.
 *
 * Dírka je skutečný otvor (CSS maska), takže prosvítá podklad na kartě,
 * při najetí i ve vybraném stavu a barvu otvoru nemusíme ladit ručně.
 */
export default function TagBadge({
  label,
  color,
  size = "sm",
  archived = false,
  className,
}: TagBadgeProps) {
  const { height, hole, text, padding } = SIZES[size];
  // Pixely na jednotku tvaru.
  const unit = height / UNITS;
  const fill = displayColor(color);
  const holeX = HOLE_X * unit;
  const mask = `radial-gradient(circle at ${holeX}px 50%, transparent ${hole}px, black ${hole + 0.5}px)`;

  const style: CSSProperties = {
    height,
    maskImage: mask,
    WebkitMaskImage: mask,
  };

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-stretch",
        text,
        "text-primary-foreground",
        archived && "opacity-70",
        className,
      )}
      style={style}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${TIP_WIDTH + OVERLAP} ${UNITS}`}
        className="shrink-0"
        style={{
          width: (TIP_WIDTH + OVERLAP) * unit,
          height,
          marginRight: -OVERLAP * unit,
        }}
      >
        <path d={TIP_PATH} fill={fill} />
      </svg>

      <span
        className={cn("flex min-w-0 items-center", padding)}
        style={{
          backgroundColor: fill,
          borderTopRightRadius: CORNER * unit,
          borderBottomRightRadius: CORNER * unit,
        }}
      >
        <span className="truncate">{label}</span>
      </span>
    </span>
  );
}
