import { Pause, Play } from "lucide-react";

import { modalItemActions } from "@/components/modals/modal-actions";

import type { RecurringPlan } from "../types";

// Vlastnosti okna, které okno platby i vkladu dostane z `useRecurringPlans`.
export interface RecurringPlanModalProps<TItem extends RecurringPlan> {
  isOpen: boolean;
  onClose: () => void;
  item: TItem | null;
  walletId: string;
  onPause?: () => void;
  onResume?: () => void;
  onDelete?: () => void;
  actionPending?: boolean;
}

/**
 * Vrátí ikony hlavičky okna uloženého plánu: Pozastavit, nebo Obnovit
 * podle stavu, a Smazat. Nový plán ikony nemá.
 */
export function getRecurringPlanHeaderActions({
  item,
  onPause,
  onResume,
  onDelete,
  disabled,
}: Pick<
  RecurringPlanModalProps<RecurringPlan>,
  "item" | "onPause" | "onResume" | "onDelete"
> & { disabled: boolean }) {
  const toggle =
    item?.status === "ACTIVE" && onPause
      ? { label: "Pozastavit", icon: Pause, onClick: onPause }
      : item?.status === "PAUSED" && onResume
        ? { label: "Obnovit", icon: Play, onClick: onResume }
        : null;

  return modalItemActions({
    actions: toggle ? [toggle] : [],
    onDelete: item ? onDelete : undefined,
    disabled,
  });
}
