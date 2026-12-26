import { Trash2, type LucideIcon } from "lucide-react";

export interface ModalHeaderAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

/**
 * Sestaví `headerActions` v jednotném pořadí: vedlejší akce (Pozastavit,
 * Archivovat…), nakonec Smazat.
 */
export function modalItemActions({
  actions = [],
  onDelete,
  deleteLabel = "Smazat",
  disabled = false,
}: {
  actions?: readonly Omit<ModalHeaderAction, "tone" | "disabled">[];
  onDelete?: () => void;
  deleteLabel?: string;
  disabled?: boolean;
}): ModalHeaderAction[] {
  return [
    ...actions.map((action) => ({ ...action, disabled })),
    ...(onDelete
      ? [
          {
            label: deleteLabel,
            icon: Trash2,
            onClick: onDelete,
            tone: "danger" as const,
            disabled,
          },
        ]
      : []),
  ];
}
