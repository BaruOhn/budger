"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import TagRow from "@/features/tags/components/TagRow";
import TagModal from "@/features/tags/components/TagModal";
import { tagsData as data } from "@/features/tags/data";
import { Tag } from "@/features/tags/types";

const TAG_ACTIONS = [
  { id: "add-tag", label: "Nový štítek", icon: "plus" as const }
];

export default function TagsPage() {
  const [modalState, setModalState] = useState<{ isOpen: boolean; tag: Tag | null }>({
    isOpen: false,
    tag: null
  });

  const openAddModal = () => setModalState({ isOpen: true, tag: null });
  const openEditModal = (tag: Tag) => setModalState({ isOpen: true, tag });
  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader 
        label="Organizace" 
        title="Moje štítky" 
      />

      <div className="flex flex-col gap-8 pb-24">
        <section>
          <div className="bg-background px-4 py-3 md:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
              Seznam všech štítků
            </p>
          </div>
          
          <div className="bg-surface rounded-l-4xl overflow-hidden shadow-sm">
            <div className="divide-y divide-border/30">
              {data.tags.map(tag => (
                <TagRow 
                  key={tag.id} 
                  tag={tag} 
                  onEdit={openEditModal}
                />
              ))}
            </div>
          </div>
        </section>
      </div>

      <FloatingActionButton 
        actions={TAG_ACTIONS} 
        onAction={(id) => id === "add-tag" && openAddModal()} 
      />

      <TagModal 
        isOpen={modalState.isOpen} 
        tag={modalState.tag}
        onClose={closeModal} 
      />
    </div>
  );
}