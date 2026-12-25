import type { ReactNode } from "react";

import UserAvatar from "@/components/ui/UserAvatar";
import type { RecordAuthor } from "@/lib/record-author";

/**
 * Vykreslí ikonu záznamu s mini avatarem autora v pravém dolním rohu. Bez autora
 * (nesdílená peněženka, smazaný účet) vrátí jen ikonu.
 */
export default function AuthorBadge({
  author,
  children,
}: {
  author: RecordAuthor | null;

  children: ReactNode;
}) {
  if (!author) {
    return children;
  }

  const authorName = author.name ?? author.email;

  return (
    <span
      className="relative inline-flex shrink-0"
      title={`Kdo přidal: ${authorName}`}
    >
      {children}

      {/* Obrys v barvě řádku oddělí avatar od ikony. */}
      <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-surface transition-shadow group-hover:ring-surface-hover">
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
