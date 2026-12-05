"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Edit2 } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import PageHeader from "@/components/ui/PageHeader";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PinButton from "@/components/ui/PinButton";
import { capitalizeFirstLetter } from "@/lib/formatters";

import { deleteBudget, setBudgetPinned } from "../actions";
import type { BudgetDetailData } from "../types";

import CreateBudgetModal from "./CreateBudgetModal";

/**
 * Hlavička detailu rozpočtu jako na ostatních stránkách: zpět na
 * rozpočty měsíce, název s měsícem a akce Připnout a Upravit
 * (rozhodnuto 1. 12. 2026, R2). Úprava otevře stejný formulář
 * jako na stránce Rozpočty.
 */
export default function BudgetDetailHeader({
  walletId,
  data,
}: {
  walletId: string;
  data: Pick<
    BudgetDetailData,
    | "id"
    | "name"
    | "pinned"
    | "monthKey"
    | "monthLabel"
    | "editData"
    | "categoryOptions"
  >;
}) {
  const dialog = useDialog();

  const [isEditOpen, setIsEditOpen] = useState(false);

  const [isPinPending, startPinTransition] = useTransition();

  const router = useRouter();

  const [, startDeleteTransition] = useTransition();

  /*
   * Smazání z okna úpravy (rozhodnutí 27). Smazání i přechod na seznam
   * běží v jednom přechodu, aby se mezitím neukázala stránka „nenalezeno“
   * smazaného rozpočtu.
   */
  const handleDelete = async () => {
    const confirmed = await dialog.confirm({
      title: "Smazat rozpočet?",
      description: "Přijdeš o nastavené limity. Transakce zůstanou zachované.",
      tone: "danger",
      confirmLabel: "Smazat rozpočet",
      cancelLabel: "Ponechat rozpočet",
    });

    if (!confirmed) {
      return;
    }

    startDeleteTransition(async () => {
      const result = await deleteBudget(walletId, data.id);

      if (!result.ok) {
        await dialog.alert({
          title: "Rozpočet se nepodařilo smazat",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      setIsEditOpen(false);
      router.replace(`/${walletId}/rozpocty?month=${data.monthKey}`);
    });
  };

  const monthLabel = capitalizeFirstLetter(data.monthLabel);

  // Připnutí na Přehled (rozhodnutí 20); jiný rozpočet měsíce se odepne.
  const togglePin = () => {
    startPinTransition(async () => {
      const result = await setBudgetPinned(walletId, data.id, !data.pinned);

      if (!result.ok) {
        await dialog.alert({
          title: "Připnutí se nepodařilo změnit",
          description: result.error,
          tone: "danger",
        });
      }
    });
  };

  return (
    <>
      <PageHeader
        title={data.name}
        back={{
          href: `/${walletId}/rozpocty?month=${data.monthKey}`,
          label: `Zpět na rozpočty – ${monthLabel}`,
        }}
        titleAddon={
          <span className="shrink-0 rounded-full bg-surface-subtle px-3 py-1 text-sm font-bold text-foreground-muted">
            {monthLabel}
          </span>
        }
        rightContent={
          <PageActions>
            <PinButton
              pinned={data.pinned}
              itemName={`rozpočet ${data.name}`}
              disabled={isPinPending}
              onToggle={togglePin}
            />

            <PageActionButton
              icon={Edit2}
              iconOnlyOnMobile
              onClick={() => setIsEditOpen(true)}
            >
              Upravit
            </PageActionButton>
          </PageActions>
        }
      />

      {isEditOpen && (
        <CreateBudgetModal
          isOpen
          onClose={() => setIsEditOpen(false)}
          categories={data.categoryOptions}
          walletId={walletId}
          monthKey={data.monthKey}
          monthLabel={monthLabel}
          budgetToEdit={data.editData}
          onDelete={handleDelete}
        />
      )}
    </>
  );
}
