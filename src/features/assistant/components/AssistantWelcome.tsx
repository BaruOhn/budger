import { BrandMark } from "@/components/ui/Brand";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { CHAT_SUGGESTIONS } from "../constants";
import SuggestionButton from "./SuggestionButton";

/** Vykreslí úvod nové konverzace s návrhy otázek. */
export default function AssistantWelcome({
  onSuggestionClick,
}: {
  onSuggestionClick: (suggestion: string) => void;
}) {
  return (
    <>
      <div className="mb-12 mt-8 flex flex-col items-center text-center md:mt-12">
        <div className="relative mb-6">
          <BrandMark
            decorative
            backdropClassName="bg-secondary-subtle"
            imageClassName="w-14 md:w-20"
          />

          <span
            aria-hidden="true"
            className={cn(
              "absolute -right-2 -top-2",
              "size-6 rounded-full",
              "border-4 border-background",
              "bg-accent",
            )}
          />
        </div>

        <h2 className={cn(TEXT.title, "max-w-xl")}>
          S čím ti dnes můžu pomoct?
        </h2>

        <p
          className={cn(
            TEXT.text,
            "mt-3 max-w-lg leading-relaxed text-foreground-muted",
          )}
        >
          Zeptej se na rozpočet, výdaje, úspory nebo své finanční návyky.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CHAT_SUGGESTIONS.map((suggestion) => (
          <SuggestionButton
            key={suggestion}
            label={suggestion}
            onClick={onSuggestionClick}
          />
        ))}
      </div>
    </>
  );
}
