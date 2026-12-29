import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

// Drobný odkaz nebo tlačítko v kartě, např. „Další tip“ nebo „Zavřít“.
export const DASHBOARD_SMALL_LINK_CLASS = cn(
  TEXT.caption,
  "inline-flex shrink-0 items-center gap-1 transition-colors hover:text-foreground",
  "focus-visible:rounded-small",
  FOCUS_RING.button,
);
