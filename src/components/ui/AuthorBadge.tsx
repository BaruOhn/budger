import type { ReactNode } from "react";

import UserAvatar from "@/components/ui/UserAvatar";
import type { RecordAuthor } from "@/lib/recordAuthor";

/**
 * Ikona záznamu s mini avatarem autora v pravém dolním rohu (NEW-8 S4,
 * rozhodnutí 31) – jako odznak na profilové fotce. Avatar má obrys
 * v barvě podkladu řádku, aby se od ikony oddělil. Bez autora (peněženka
 * jen pro jednoho, smazaný účet) se ukáže jen ikona.
 *
 * Jméno autora uslyší čtečka a ukáže se po najetí myší.
 */
export default function AuthorBadge({
  author,
  children,
}: {
  author: RecordAuthor | null;

  // Ikona záznamu (kategorie, spoření).
  children: ReactNode;
}) {
  if (!author) {
    return children;
  }

  const authorName = author.name ?? author.email ?? "neznámý člen";

  return (
    <span
      className="relative inline-flex shrink-0"
      title={`Kdo přidal: ${authorName}`}
    >
      {children}

      <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-surface transition-[box-shadow] group-hover:ring-surface-hover">
        <UserAvatar
          size="xs"
          decorative
          name={author.name}
          email={author.email}
          colors={author.avatarColors}
        />
      </span>

      <span className="sr-only">, kdo přidal: {authorName}</span>
    </span>
  );
}
