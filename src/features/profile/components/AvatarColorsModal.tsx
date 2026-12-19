"use client";

import { useState, useTransition } from "react";

import { RotateCcw } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { ColorPicker } from "@/components/ui/ColorPicker";
import InlineAlert from "@/components/ui/InlineAlert";
import UserAvatar from "@/components/ui/UserAvatar";

import {
  AVATAR_TEXT_EXTRA_COLORS,
  type AvatarColors,
} from "@/lib/avatarColors";
import { getDefaultColor } from "@/lib/defaultColors";

import { updateAvatarColors } from "../actions";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/*
 * Výchozí avatar je fialový podle motivu (tokeny `avatar`). Když si
 * uživatel začne vybírat, výběr vychází z nejbližší dvojice z palety.
 */
const DEFAULT_LIKE_COLORS: AvatarColors = {
  background: getDefaultColor("light-lavender"),
  text: getDefaultColor("violet"),
};

const sameColors = (first: AvatarColors | null, second: AvatarColors | null) =>
  first?.background === second?.background && first?.text === second?.text;

/**
 * Úprava barev avatara (NEW-8 S1, rozhodnutí 31) – otevírá ji tužka
 * u avatara v kartě Profilu. Pozadí i písmo z palety aplikace, bez
 * omezení kontrastu; náhled nahoře se mění hned při výběru, uloží se
 * až tlačítkem. „Výchozí barvy“ je akce v hlavičce okna (rozhodnutí 28).
 *
 * Okno se vykresluje jen otevřené, výběr tak začíná uloženými barvami.
 */
export default function AvatarColorsModal({
  name,
  email,
  savedColors,
  onClose,
  onSaved,
}: {
  name: string | null;
  email: string | null;
  savedColors: AvatarColors | null;
  onClose: () => void;
  onSaved: (colors: AvatarColors | null) => void;
}) {
  const [draft, setDraft] = useState(savedColors);

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const selected = draft ?? DEFAULT_LIKE_COLORS;

  const isDirty = !sameColors(draft, savedColors);

  const change = (colors: AvatarColors | null) => {
    setDraft(colors);
    setError(null);
  };

  const save = () => {
    startTransition(async () => {
      const result = await updateAvatarColors(draft);

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onSaved(draft);
      onClose();
    });
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Barvy avatara"
      size="md"
      isDirty={isDirty}
      closeOnEscape={!isPending}
      headerActions={
        draft
          ? [
              {
                label: "Výchozí barvy",
                icon: RotateCcw,
                onClick: () => change(null),
                disabled: isPending,
              },
            ]
          : []
      }
      footer={
        <Button
          variant="primary"
          size="xl"
          type="button"
          onClick={save}
          disabled={isPending || !isDirty}
        >
          {isPending ? "Ukládám..." : "Uložit"}
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        {error && (
          <InlineAlert tone="danger" title="Barvy se nepodařilo uložit">
            {error}
          </InlineAlert>
        )}

        {/* Náhled – stejný velký avatar jako v kartě Profilu. */}
        <div className="flex flex-col items-center gap-2">
          <UserAvatar size="lg" name={name} email={email} colors={draft} />

          <p className={cn(TEXT.text, "text-center text-foreground-muted")}>
            Avatar uvidí i ostatní členové sdílených peněženek.
          </p>
        </div>

        <ColorPicker
          label="Barva pozadí"
          value={draft ? selected.background : ""}
          onChange={(background) => change({ ...selected, background })}
          disabled={isPending}
        />

        <ColorPicker
          label="Barva písma"
          value={draft ? selected.text : ""}
          onChange={(text) => change({ ...selected, text })}
          disabled={isPending}
          extraColors={AVATAR_TEXT_EXTRA_COLORS}
        />
      </div>
    </Modal>
  );
}
