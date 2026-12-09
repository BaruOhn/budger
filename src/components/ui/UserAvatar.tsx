import { avatarDisplayColor, type AvatarColors } from "@/lib/avatarColors";
import { cn } from "@/lib/utils";

const SIZE_CLASS = {
  // Mini avatar autora záznamu na ikoně řádku (NEW-8 S4).
  xs: "size-5 text-[8px]",

  // Uživatelské menu (postranní menu, horní lišta).
  sm: "size-9 text-sm",

  // Karta identity v Profilu.
  lg: "size-16 text-2xl",
} as const;

/*
 * Iniciály ze jména („Barbora Novák“ → „BN“). Jméno je nepovinné,
 * bez něj se použije první písmeno e-mailu.
 */
function getInitials(name: string | null, email: string | null): string {
  const fromName = (name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  const initials = fromName || email?.trim().charAt(0) || "?";

  return initials.toLocaleUpperCase("cs-CZ");
}

/**
 * Výchozí avatar uživatele: iniciály na klidné fialové skvrně, stejně
 * tlumené jako jezevec nahoře v menu (barva `avatar` vychází z jeho
 * skvrny). Nemá plnou primární barvu, aby nestrhával pozornost, a je
 * o stupeň tmavší (v tmavém motivu světlejší) než zvýraznění při
 * najetí, takže na tlačítku menu nesplyne s podkladem.
 */
export default function UserAvatar({
  name,
  email,
  size = "sm",
  decorative = false,
  colors = null,
}: {
  name: string | null;
  email: string | null;
  size?: keyof typeof SIZE_CLASS;

  // Uvnitř tlačítka s vlastním popiskem čtečka avatar přeskočí.
  decorative?: boolean;

  /*
   * Barvy, které si uživatel vybral v Profilu (NEW-8 S1). Vykreslují se
   * přes `avatarDisplayColor`, takže odpovídají vzorkům ve výběru.
   * Bez nich výchozí fialová podle motivu.
   */
  colors?: AvatarColors | null;
}) {
  const initials = getInitials(name, email);

  return (
    <span
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": `Iniciály uživatele ${initials}` })}
      style={
        colors
          ? {
              backgroundColor: avatarDisplayColor(colors.background),
              color: avatarDisplayColor(colors.text),
            }
          : undefined
      }
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-black",
        "transition-colors",
        !colors && "bg-avatar text-avatar-foreground",
        SIZE_CLASS[size],
      )}
    >
      {initials}
    </span>
  );
}
