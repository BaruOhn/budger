"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import InlineAlert from "@/components/ui/InlineAlert";
import { TEXT } from "@/components/ui/typography";
import UserAvatar from "@/components/ui/UserAvatar";
import {
  AVATAR_COMBINATION_GROUPS,
  type AvatarColors,
} from "@/lib/avatar-colors";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { cn } from "@/lib/utils";

import { updateAvatarColors } from "../actions";

const sameColors = (first: AvatarColors | null, second: AvatarColors | null) =>
  first?.background === second?.background && first?.text === second?.text;

/**
 * Vykreslí okno pro výběr barev avatara z hotových kombinací pozadí
 * a písma. Nabízíme jen kombinace, které jsou čitelné.
 *
 * Okno se vykresluje jen otevřené, výběr tak začíná uloženými barvami.
 * Náhled se mění hned, uložíme až tlačítkem.
 */
export default function AvatarColorsModal({
  name,
  email,
  savedColors,
  onClose,
  onSaved,
}: {
  name: string | null;
  email: string;
  savedColors: AvatarColors | null;
  onClose: () => void;
  onSaved: (colors: AvatarColors | null) => void;
}) {
  const [draft, setDraft] = useState(savedColors);
  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const isDirty = !sameColors(draft, savedColors);

  const change = (colors: AvatarColors | null) => {
    setDraft(colors);
    setError(null);
  };

  const save = () => {
    startTransition(async () => {
      try {
        const result = await updateAvatarColors(draft);

        if (!result.ok) {
          setError(result.error);
          return;
        }

        onSaved(draft);
        onClose();
      } catch {
        setError(CONNECTION_ERROR_MESSAGE);
      }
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
          {isPending ? "Ukládám…" : "Uložit"}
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

        {AVATAR_COMBINATION_GROUPS.map((group) => (
          <fieldset
            key={group.title}
            disabled={isPending}
            className="min-w-0 space-y-3"
          >
            <legend className={cn(TEXT.strong, "text-foreground-muted")}>
              {group.title}
            </legend>

            {/* Stejná mřížka a výběr jako `ColorPicker`. */}
            <div className="grid min-w-0 grid-cols-[repeat(auto-fit,2.75rem)] justify-center gap-2">
              {group.combinations.map((combination) => {
                const isSelected = sameColors(draft, combination);

                return (
                  <button
                    key={combination.name}
                    type="button"
                    onClick={() =>
                      change({
                        background: combination.background,
                        text: combination.text,
                      })
                    }
                    aria-label={combination.name}
                    title={combination.name}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-full",
                      "transition-[background-color,box-shadow]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                      isSelected
                        ? "bg-primary-subtle ring-2 ring-inset ring-primary"
                        : "hover:bg-surface-hover",
                    )}
                  >
                    <UserAvatar
                      decorative
                      name={name}
                      email={email}
                      colors={combination}
                    />
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}
