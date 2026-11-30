"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";

import { Archive, ChevronDown } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import { Plus } from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";

import ViewModeToggle, { type ViewMode } from "@/components/ui/ViewModeToggle";

import { cn } from "@/lib/utils";

import TagCard from "./TagCard";
import TagModal from "./TagModal";
import TagRow from "./TagRow";

import { deleteTag, restoreTag } from "../actions";

import type { Tag, TagsPageData } from "../types";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";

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
}: {
  data: TagsPageData;
  walletId: string;
}) {
  const router = useRouter();
  const dialog = useDialog();

  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,

    tag: null,
  });

  const [isArchiveOpen, setIsArchiveOpen] = useState(false);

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

  const handleDelete = async (tag: Tag) => {
    if (pendingDeleteId || pendingRestoreId) {
      return;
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
      return;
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

      return;
    }

    router.refresh();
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
    <div className="flex flex-col gap-8 pb-24">
      {/* Akce záložky nastavení; na mobilu je v plovoucím „+“. */}
      <div className={cn("hidden justify-end md:flex", PAGE_GUTTER_RIGHT)}>
        <PageActionButton icon={Plus} onClick={openAddModal}>
          Nový štítek
        </PageActionButton>
      </div>

      {data.tags.length === 0 ? (
        <BudgerEmptyState
          title="Žádné aktivní štítky"
          description="Vytvořte si barevné štítky a označujte jimi své příjmy a výdaje."
        />
      ) : (
        <section>
          <div
            className={cn(
              "flex min-h-15 items-center justify-between gap-4 py-4 pl-4",
              // Přepínač zobrazení zarovnaný s tlačítky hlavičky.
              PAGE_GUTTER_RIGHT,
            )}
          >
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
              Aktivní štítky
            </p>

            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>

          <TagCollection
            tags={data.tags}
            viewMode={viewMode}
            pendingDeleteId={pendingDeleteId}
            pendingRestoreId={pendingRestoreId}
            onEdit={openEditModal}
            onDelete={handleDelete}
          />
        </section>
      )}

      {data.archivedTags.length > 0 && (
        <section>
          <button
            type="button"
            onClick={() => setIsArchiveOpen((current) => !current)}
            aria-expanded={isArchiveOpen}
            className="
              flex w-full
              items-center justify-between
              gap-4
              rounded-l-3xl
              bg-surface-subtle
              px-5 py-4
              text-left
              transition-colors
              hover:bg-surface-hover
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-focus-ring
            "
          >
            <span className="flex items-center gap-3">
              <Archive
                size={18}
                aria-hidden
                className="text-foreground-muted"
              />

              <span className="font-black text-foreground">
                Archivované štítky
              </span>

              <span
                className="
                  rounded-full
                  bg-surface-active
                  px-2 py-0.5
                  text-xs font-black
                  text-foreground-muted
                "
              >
                {data.archivedTags.length}
              </span>
            </span>

            <ChevronDown
              size={20}
              aria-hidden
              className={cn(
                "text-foreground-muted",
                "transition-transform",
                isArchiveOpen && "rotate-180",
              )}
            />
          </button>

          {isArchiveOpen && (
            <div className="mt-3">
              <TagCollection
                tags={data.archivedTags}
                viewMode={viewMode}
                pendingDeleteId={pendingDeleteId}
                pendingRestoreId={pendingRestoreId}
                onRestore={handleRestore}
              />
            </div>
          )}
        </section>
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
        />
      )}
    </div>
  );
}

function TagCollection({
  tags,
  viewMode,
  pendingDeleteId,
  pendingRestoreId,
  onEdit,
  onDelete,
  onRestore,
}: {
  tags: Tag[];
  viewMode: ViewMode;

  pendingDeleteId: string | null;

  pendingRestoreId: string | null;

  onEdit?: (tag: Tag) => void;

  onDelete?: (tag: Tag) => void;

  onRestore?: (tag: Tag) => void;
}) {
  if (viewMode === "list") {
    return (
      <div className="overflow-hidden rounded-l-3xl bg-surface">
        <div className="divide-y divide-border">
          {tags.map((tag) => (
            <TagRow
              key={tag.id}
              tag={tag}
              pending={
                pendingDeleteId === tag.id || pendingRestoreId === tag.id
              }
              onEdit={onEdit}
              onDelete={onDelete}
              onRestore={onRestore}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4",
        // Mřížka karet má okraj vpravo jako dlaždice Přehledu.
        PAGE_GUTTER_RIGHT,
      )}
    >
      {tags.map((tag) => (
        <TagCard
          key={tag.id}
          tag={tag}
          pending={pendingDeleteId === tag.id || pendingRestoreId === tag.id}
          onEdit={onEdit}
          onDelete={onDelete}
          onRestore={onRestore}
        />
      ))}
    </div>
  );
}
