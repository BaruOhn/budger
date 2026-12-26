"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Edit2 } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import PinButton from "@/components/ui/PinButton";
import { useServerAction } from "@/components/ui/use-server-action";
import { APP_TIME_ZONE, dateToDateOnlyInTimeZone } from "@/lib/date-only";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthTitle } from "@/lib/month-format";

import { deleteBudget, setBudgetPinned } from "../actions";
import type { BudgetDetailData } from "../types";
import BudgetModal from "./BudgetModal";

/**
 * Vykreslí hlavičku detailu rozpočtu: odkaz zpět na rozpočty měsíce,
 * název s měsícem a akce Připnout a Upravit.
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
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const pin = useServerAction();
  const remove = useServerAction();
  const monthLabel = capitalizeFirstLetter(data.monthLabel);

  /*
   * Smazání i přechod na seznam běží v jednom přechodu, aby se mezitím
   * neukázala stránka „nenalezeno“ smazaného rozpočtu.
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

    await remove.run(() => deleteBudget(walletId, data.id), {
      errorTitle: "Rozpočet se nepodařilo smazat",
      onSuccess: () => {
        setIsEditOpen(false);
        router.replace(`/${walletId}/rozpocty?month=${data.monthKey}`);
      },
    });
  };

  // Připnutím se jiný rozpočet měsíce odepne.
  const togglePin = () => {
    void pin.run(() => setBudgetPinned(walletId, data.id, !data.pinned), {
      errorTitle: "Připnutí se nepodařilo změnit",
    });
  };

  return (
    <>
      <PageHeader
        // Měsíc je součástí nadpisu jako u Rozpočtů: „Jídlo na prosinec“.
        title={`${data.name} na ${formatMonthTitle(
          data.monthKey,
          dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE).slice(0, 7),
        )}`}
        back={{
          href: `/${walletId}/rozpocty?month=${data.monthKey}`,
          label: `Zpět na rozpočty – ${monthLabel}`,
        }}
        rightContent={
          <PageActions>
            <PinButton
              pinned={data.pinned}
              itemName={`rozpočet ${data.name}`}
              disabled={pin.isPending}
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
        <BudgetModal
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
