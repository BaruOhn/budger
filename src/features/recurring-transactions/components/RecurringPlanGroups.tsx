import { Fragment, type ReactNode } from "react";

import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";

import type { RecurringTransactionStatus } from "../types";

const STATUS_GROUPS = [
  { status: "ACTIVE", title: "Aktivní" },
  { status: "PAUSED", title: "Pozastavené" },
] satisfies { status: RecurringTransactionStatus; title: string }[];

/**
 * Vykreslí plány rozdělené na aktivní a pozastavené. Prázdnou skupinu
 * vynechá, stav plánu tak řádek nemusí opakovat.
 */
export default function RecurringPlanGroups<
  TItem extends { id: string; status: RecurringTransactionStatus },
>({
  items,
  renderRow,
}: {
  items: readonly TItem[];
  renderRow: (item: TItem) => ReactNode;
}) {
  return (
    <div className="space-y-8">
      {STATUS_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.status === group.status);

        if (groupItems.length === 0) {
          return null;
        }

        return (
          <section key={group.status}>
            <SectionHeading
              title={group.title}
              className={`mb-0 min-h-15 py-4 ${PAGE_GUTTER_RIGHT}`}
            />

            <div className="divide-y divide-border overflow-hidden rounded-bleed bg-surface">
              {groupItems.map((item) => (
                <Fragment key={item.id}>{renderRow(item)}</Fragment>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
