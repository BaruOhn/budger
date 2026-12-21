import { useId } from "react";
import {
  Banknote,
  ChartPie,
  Coins,
  PiggyBank,
  Receipt,
  ShoppingBag,
  Target,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { getDefaultColor } from "@/lib/default-colors";
import { cn } from "@/lib/utils";

/*
 * Textura z ikonek financí v barvách palety. Ikony tvoří jednu dlaždici
 * SVG `<pattern>`, kterou prohlížeč opakuje, takže v DOM je jen pár
 * desítek prvků bez ohledu na velikost obrazovky. Ikony jsou z Lucide.
 */

const TILE_WIDTH = 264;
const TILE_HEIGHT = 228;
const ICON_SIZE = 22;

const VIOLET = getDefaultColor("violet");
const LAVENDER = getDefaultColor("lavender");
const BLUE = getDefaultColor("blue");
const TEAL = getDefaultColor("teal");
const AMBER = getDefaultColor("amber");
const CORAL = getDefaultColor("coral");
const MAGENTA = getDefaultColor("magenta");

// Posunuté řady a natočení skrývají, že se dlaždice opakuje.
const TILE_ICONS: {
  Icon: LucideIcon;
  x: number;
  y: number;
  rotate: number;
  color: string;
}[] = [
  { Icon: Coins, x: 14, y: 12, rotate: -12, color: VIOLET },
  { Icon: PiggyBank, x: 104, y: 22, rotate: 8, color: CORAL },
  { Icon: ChartPie, x: 196, y: 8, rotate: -6, color: TEAL },
  { Icon: Wallet, x: 58, y: 84, rotate: 10, color: AMBER },
  { Icon: Receipt, x: 150, y: 92, rotate: -10, color: LAVENDER },
  { Icon: Target, x: 232, y: 78, rotate: 4, color: VIOLET },
  { Icon: Banknote, x: 10, y: 158, rotate: 6, color: BLUE },
  { Icon: ShoppingBag, x: 102, y: 168, rotate: -8, color: MAGENTA },
  { Icon: TrendingUp, x: 192, y: 152, rotate: 12, color: VIOLET },
];

export default function FinanceTexture({
  className,
  fade = "center",
}: {
  className?: string;

  // `center`: uprostřed za textem textura mizí, aby text zůstal čitelný.
  fade?: "center" | "none";
}) {
  const patternId = useId();

  const mask =
    fade === "center"
      ? "radial-gradient(ellipse 55% 50% at 50% 50%, transparent 35%, black 100%)"
      : undefined;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 size-full",
        className,
      )}
      style={{
        opacity: "var(--texture-opacity)",
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    >
      <defs>
        <pattern
          id={patternId}
          width={TILE_WIDTH}
          height={TILE_HEIGHT}
          patternUnits="userSpaceOnUse"
        >
          {TILE_ICONS.map(({ Icon, x, y, rotate, color }, index) => (
            <g
              key={index}
              transform={`rotate(${rotate} ${x + ICON_SIZE / 2} ${y + ICON_SIZE / 2})`}
            >
              <Icon
                x={x}
                y={y}
                size={ICON_SIZE}
                color={color}
                strokeWidth={1.75}
              />
            </g>
          ))}
        </pattern>
      </defs>

      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
