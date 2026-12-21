"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import ArchiveSection from "@/components/ui/ArchiveSection";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { useArchiveActions } from "@/components/ui/use-archive-actions";
import { useViewMode } from "@/components/ui/use-view-mode";
import ViewModeToggle from "@/components/ui/ViewModeToggle";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";
import { pluralize } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ViewMode } from "@/lib/view-mode";

import { deleteTag, restoreTag } from "../actions";
import type { Tag, TagsPageData } from "../types";
import TagCard from "./TagCard";
import TagModal from "./TagModal";
import TagRow from "./TagRow";

const TAG_ACTIONS = [
  { id: "add-tag", label: "Nový štítek", icon: "plus" as const },
];

/**
 * Vykreslí záložku Štítky v Nastavení peněženky: aktivní štítky, archiv
 * a okno úpravy.
 */
export default function TagsClientPage({
  data,
  walletId,
  initialViewMode,
}: {
  data: TagsPageData;
  walletId: string;
  // Naposledy zvolené zobrazení z cookie.
  initialViewMode: ViewMode;
}) {
  const router = useRouter();
  const [viewMode, setViewMode] = useViewMode("tags", initialViewMode);

  // `null` je nový štítek, `undefined` zavřené okno.
  const [editing, setEditing] = useState<Tag | null | undefined>();

  const archive = useArchiveActions<Tag>({
    remove: (tag) => deleteTag(walletId, tag.id),
    restore: (tag) => restoreTag(walletId, tag.id),
    removeErrorTitle: "Štítek se nepodařilo smazat",
    restoreErrorTitle: "Štítek se nepodařilo obnovit",

    confirmRemove: (tag) =>
      tag.usage.total > 0
        ? {
            title: "Archivovat štítek?",
            description: (
              <>
                Štítek <strong className="text-foreground">{tag.name}</strong>{" "}
                zůstane zachovaný u historických transakcí, ale nebude možné jej
                nově přiřazovat.
              </>
            ),
            tone: "warning",
            confirmLabel: "Archivovat štítek",
            cancelLabel: "Ponechat štítek",
          }
        : {
            title: "Trvale smazat štítek?",
            description: (
              <>
                Štítek <strong className="text-foreground">{tag.name}</strong>{" "}
                po smazání už nepůjde obnovit.
              </>
            ),
            tone: "danger",
            confirmLabel: "Trvale smazat štítek",
            cancelLabel: "Ponechat štítek",
          },

    confirmRestore: (tag) => ({
      title: "Obnovit štítek?",
      description: (
        <>
          Štítek <strong className="text-foreground">{tag.name}</strong> bude
          znovu dostupný pro přiřazení k novým transakcím.
        </>
      ),
      tone: "primary",
      confirmLabel: "Obnovit štítek",
      cancelLabel: "Ponechat archivovaný",
    }),
  });

  const closeModal = () => setEditing(undefined);

  const removeEditing = async () => {
    if (editing && (await archive.remove(editing))) {
      closeModal();
    }
  };

  return (
    <>
      {/* Na mobilu je stejná akce v plovoucím „+“. */}
      <WalletSettingsHeader
        walletId={walletId}
        actions={
          <PageActionButton icon={Plus} onClick={() => setEditing(null)}>
            Nový štítek
          </PageActionButton>
        }
      />

      <div className="flex flex-col gap-8">
        {data.tags.length === 0 ? (
          <BudgerEmptyState
            title="Žádné aktivní štítky"
            description="Vytvoř si barevné štítky a označuj jimi své příjmy a výdaje."
          />
        ) : (
          <section>
            <SectionHeading
              title="Aktivní štítky"
              action={
                <ViewModeToggle value={viewMode} onChange={setViewMode} />
              }
              className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
            />

            <TagCollection
              tags={data.tags}
              viewMode={viewMode}
              onOpen={setEditing}
            />
          </section>
        )}

        {data.archivedTags.length > 0 && (
          <ArchiveSection
            title="Archivované štítky"
            countLabel={`${data.archivedTags.length} ${pluralize(data.archivedTags.length, "štítek", "štítky", "štítků")}`}
          >
            <TagCollection
              tags={data.archivedTags}
              viewMode={viewMode}
              onOpen={archive.restore}
            />
          </ArchiveSection>
        )}

        <FloatingActionButton
          actions={TAG_ACTIONS}
          onAction={() => setEditing(null)}
        />

        {editing !== undefined && (
          <TagModal
            key={editing?.id ?? "new-tag"}
            isOpen
            tag={editing}
            onClose={closeModal}
            onSaved={() => {
              closeModal();
              router.refresh();
            }}
            walletId={walletId}
            // Používaný štítek jde jen archivovat, nepoužitý smazat.
            onArchive={
              editing && editing.usage.total > 0 ? removeEditing : undefined
            }
            onDelete={
              editing && editing.usage.total === 0 ? removeEditing : undefined
            }
          />
        )}
      </div>
    </>
  );
}

function TagCollection({
  tags,
  viewMode,
  onOpen,
}: {
  tags: Tag[];
  viewMode: ViewMode;
  // Aktivní štítek otevře úpravu, archivovaný nabídku obnovení.
  onOpen: (tag: Tag) => void;
}) {
  if (viewMode === "list") {
    return (
      <div className="overflow-hidden rounded-bleed bg-surface">
        <div className="divide-y divide-border">
          {tags.map((tag) => (
            <TagRow key={tag.id} tag={tag} onOpen={onOpen} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        // Sloupců je, kolik se jich vejde podle místa pro obsah, ne podle šířky okna.
        "grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3",
        PAGE_GUTTER_RIGHT,
      )}
    >
      {tags.map((tag) => (
        <TagCard key={tag.id} tag={tag} onOpen={onOpen} />
      ))}
    </div>
  );
}
