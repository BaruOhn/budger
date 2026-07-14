"use client";

import { useState } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import ViewModeToggle, {
  type ViewMode,
} from "@/components/ui/ViewModeToggle";

import TagCard from "./TagCard";
import TagModal from "./TagModal";
import TagRow from "./TagRow";

import {
  Tag,
  TagsPageData,
} from "../types";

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
  const [viewMode, setViewMode] =
    useState<ViewMode>("list");

  const [modalState, setModalState] =
    useState<ModalState>({
      isOpen: false,
      tag: null,
    });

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

  return (
    <div className="flex flex-col gap-8 pb-24">
      {data.tags.length === 0 ? (
        <BudgerEmptyState
          title="Zatím žádné štítky"
          description="Vytvoř si barevné štítky a označ si své příjmy a výdaje pro lepší přehled."
        />
      ) : (
        <section>
          <div
            className="
              flex min-h-15
              items-center justify-between
              gap-4
              px-4 py-4
            "
          >
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
              Seznam všech štítků
            </p>

            <ViewModeToggle
              value={viewMode}
              onChange={setViewMode}
            />
          </div>

          {viewMode === "list" ? (
            <div className="overflow-hidden rounded-l-3xl bg-surface">
              <div className="divide-y divide-border">
                {data.tags.map((tag) => (
                  <TagRow
                    key={tag.id}
                    tag={tag}
                    onEdit={openEditModal}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div
              className="
                grid
                grid-cols-2
                gap-3
                px-4
                md:grid-cols-3
                md:px-6
                xl:grid-cols-4
              "
            >
              {data.tags.map((tag) => (
                <TagCard
                  key={tag.id}
                  tag={tag}
                  onEdit={openEditModal}
                />
              ))}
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

      <TagModal
        isOpen={modalState.isOpen}
        tag={modalState.tag}
        onClose={closeModal}
        walletId={walletId}
      />
    </div>
  );
}