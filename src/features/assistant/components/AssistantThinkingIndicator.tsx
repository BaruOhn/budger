import { BrandMark } from "@/components/ui/Brand";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

const DOT_DELAYS = ["0ms", "180ms", "360ms"];

/**
 * „Budger přemýšlí…“ během čekání na odpověď asistenta. Jezevec na
 * skvrně jako v menu, za textem se postupně rozsvěcují tři drobné tečky
 * („vlna“) – velikost teček se odvíjí od písma, takže k textu sedí.
 * Animace jsou v `globals.css` a při omezení pohybu se vypnou.
 */
export default function AssistantThinkingIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Budger připravuje odpověď"
      className={cn(
        "mr-auto flex items-center gap-3",
        "rounded-surface rounded-bl-small bg-surface",
        "py-3 pl-4 pr-5",
      )}
    >
      {/* Jezevec na stejné skvrně jako v menu, bez animace. */}
      <BrandMark decorative className="size-10" imageClassName="w-8" />

      <span
        aria-hidden="true"
        className={cn(TEXT.text, "flex items-baseline text-foreground-muted")}
      >
        Budger přemýšlí
        <span className="ml-0.5 inline-flex gap-[0.2em]">
          {DOT_DELAYS.map((delay) => (
            <span
              key={delay}
              className="budger-thinking-dot inline-block size-[0.22em] rounded-full bg-current"
              style={{ animationDelay: delay }}
            />
          ))}
        </span>
      </span>

      <span className="sr-only">Probíhá načítání odpovědi.</span>
    </div>
  );
}
