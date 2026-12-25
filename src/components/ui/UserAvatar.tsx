import type { AvatarColors } from "@/lib/avatar-colors";
import { cn } from "@/lib/utils";

// Velikost iniciál určuje průměr kolečka, proto mimo styly `TEXT`.
const SIZE_CLASS = {
  // Autor záznamu na ikoně řádku.
  xs: "size-5 text-[8px]",
  sm: "size-9 text-sm",
  lg: "size-16 text-2xl",
} as const;

// Jméno je nepovinné, bez něj použijeme první písmeno e-mailu.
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

/** Vykreslí avatar uživatele s iniciálami. */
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

  // Uvnitř tlačítka s vlastním popiskem avatar čtečka přeskočí.
  decorative?: boolean;

  // Barvy vybrané v Profilu; bez nich výchozí fialová podle motivu.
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
          ? { backgroundColor: colors.background, color: colors.text }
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
