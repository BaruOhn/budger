"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";

import ArchiveSection from "@/components/ui/ArchiveSection";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import { Plus } from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import { useViewMode } from "@/components/ui/useViewMode";
import ViewModeToggle from "@/components/ui/ViewModeToggle";
import type { ViewMode } from "@/lib/view-mode";

import { pluralize } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import TagCard from "./TagCard";
import TagModal from "./TagModal";
import TagRow from "./TagRow";

import { deleteTag, restoreTag } from "../actions";

import type { Tag, TagsPageData } from "../types";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";
import SectionHeading from "@/components/ui/SectionHeading";

const TAG_ACTIONS = [
  {
    id: "add-tag",

    label: "Nový štítek",

    icon: "plus" as const,
  },
];

interface ModalState {
  isOpen: boolean;
  tag: Tag | null;
}

export default function TagsInteractivity({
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
  const dialog = useDialog();

  const [viewMode, setViewMode] = useViewMode("tags", initialViewMode);

  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,

    tag: null,
  });

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const [pendingRestoreId, setPendingRestoreId] = useState<string | null>(null);

  const openAddModal = () => {
    setModalState({
      isOpen: true,

      tag: null,
    });
  };

  const openEditModal = (tag: Tag) => {
    setModalState({
      isOpen: true,

      tag,
    });
  };

  const closeModal = () => {
    setModalState({
      isOpen: false,

      tag: null,
    });
  };

  const handleSaved = () => {
    closeModal();
    router.refresh();
  };

  // Vrací, zda se provedlo – okno úpravy se pak zavře.
  const handleDelete = async (tag: Tag): Promise<boolean> => {
    if (pendingDeleteId || pendingRestoreId) {
      return false;
    }

    const willArchive = tag.usage.total > 0;

    const confirmed = await dialog.confirm({
      title: willArchive ? "Archivovat štítek?" : "Trvale smazat štítek?",

      description: willArchive ? (
        <>
          Štítek <strong className="text-foreground">{tag.name}</strong> zůstane
          zachovaný u historických transakcí, ale nebude možné jej nově
          přiřazovat.
        </>
      ) : (
        <>
          Štítek <strong className="text-foreground">{tag.name}</strong> bude
          trvale odstraněn.{" "}
          <strong className="text-foreground">
            Tuto akci nelze vrátit zpět.
          </strong>
        </>
      ),

      tone: willArchive ? "warning" : "danger",

      confirmLabel: willArchive ? "Archivovat štítek" : "Trvale smazat štítek",

      cancelLabel: "Ponechat štítek",
    });

    if (!confirmed) {
      return false;
    }

    setPendingDeleteId(tag.id);

    const result = await deleteTag(walletId, tag.id);

    setPendingDeleteId(null);

    if (!result.ok) {
      await dialog.alert({
        title: "Štítek se nepodařilo odstranit",
        description: result.error,
        tone: "danger",
        confirmLabel: "Zavřít",
      });

      return false;
    }

    router.refresh();

    return true;
  };

  // Archivace / smazání z okna úpravy; po provedení se okno zavře.
  const runModalDelete = async () => {
    const item = modalState.tag;

    if (item && (await handleDelete(item))) {
      closeModal();
    }
  };

  const handleRestore = async (tag: Tag) => {
    if (pendingDeleteId || pendingRestoreId) {
      return;
    }

    const confirmed = await dialog.confirm({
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
    });

    if (!confirmed) {
      return;
    }

    setPendingRestoreId(tag.id);

    const result = await restoreTag(walletId, tag.id);

    setPendingRestoreId(null);

    if (!result.ok) {
      await dialog.alert({
        title: "Štítek se nepodařilo obnovit",
        description: result.error,
        tone: "danger",
        confirmLabel: "Zavřít",
      });

      return;
    }

    router.refresh();
  };

  return (
    <>
      {/* Akce záložky v řádku nadpisu; na mobilu je v plovoucím „+“. */}
      <WalletSettingsHeader
        walletId={walletId}
        actions={
          <PageActionButton icon={Plus} onClick={openAddModal}>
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
            {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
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
              onOpen={openEditModal}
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
              onOpen={handleRestore}
            />
          </ArchiveSection>
        )}

        <FloatingActionButton
          actions={TAG_ACTIONS}
          onAction={(id) => {
            if (id === "add-tag") {
              openAddModal();
            }
          }}
        />

        {modalState.isOpen && (
          <TagModal
            key={modalState.tag?.id ?? "new-tag"}
            isOpen
            tag={modalState.tag}
            onClose={closeModal}
            onSaved={handleSaved}
            walletId={walletId}
            onArchive={
              modalState.tag && modalState.tag.usage.total > 0
                ? () => runModalDelete()
                : undefined
            }
            onDelete={
              modalState.tag && modalState.tag.usage.total === 0
                ? () => runModalDelete()
                : undefined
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

  // Klik na štítek (rozhodnutí 27): úprava, nebo obnovení archivovaného.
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
        "grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3",
        // Mřížka karet má okraj vpravo jako dlaždice Přehledu. Sloupců je,
        // kolik se jich vejde při minimální šířce dlaždice (FE-1) – podle
        // místa pro obsah, ne podle šířky okna.
        PAGE_GUTTER_RIGHT,
      )}
    >
      {tags.map((tag) => (
        <TagCard key={tag.id} tag={tag} onOpen={onOpen} />
      ))}
    </div>
  );
}
