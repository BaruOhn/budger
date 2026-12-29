import { CalendarDays, Repeat } from "lucide-react";

import Field from "@/components/ui/Field";
import PickerTile from "@/components/ui/form/PickerTile";
import { formatDateOnlyLabel } from "@/lib/date-label";

import { RECURRENCE_FREQUENCY_OPTIONS } from "../constants";
import {
  RECURRING_PLAN_WORDS,
  type RecurringScheduleErrors,
  type RecurringScheduleView,
} from "../recurring-schedule-form";
import type { RecurringPlanKind } from "../types";
import type { RecurringScheduleState } from "../use-recurring-schedule";

/**
 * Vykreslí pole harmonogramu v okně pravidelné platby nebo vkladu:
 * opakování a termín vedle sebe, datum ukončení pod nimi. Každé pole
 * otevře výběr v dílčím pohledu okna.
 */
export default function RecurringScheduleFields({
  schedule,
  kind,
  errors,
  onOpenView,
}: {
  schedule: RecurringScheduleState;
  kind: RecurringPlanKind;
  errors: RecurringScheduleErrors;
  onOpenView: (view: RecurringScheduleView) => void;
}) {
  const { saved, today, values } = schedule;
  const words = RECURRING_PLAN_WORDS[kind];
  const frequencyLabel =
    RECURRENCE_FREQUENCY_OPTIONS.find(
      (option) => option.value === values.frequency,
    )?.label ?? "";

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Opakování">
          <PickerTile
            onOpen={() => onOpenView("frequency")}
            leading={<Repeat size={22} aria-hidden="true" />}
          >
            {frequencyLabel}
          </PickerTile>
        </Field>

        <Field
          label={saved ? words.next : words.first}
          required
          error={errors.nextDate}
        >
          <PickerTile
            onOpen={() => onOpenView("nextDate")}
            leading={<CalendarDays size={22} aria-hidden="true" />}
          >
            {formatDateOnlyLabel(values.nextDate, today)}
          </PickerTile>
        </Field>
      </div>

      <Field label="Datum ukončení (volitelné)" error={errors.endsAt}>
        <PickerTile
          onOpen={() => onOpenView("endsAt")}
          leading={<CalendarDays size={22} aria-hidden="true" />}
        >
          {values.endsAt
            ? formatDateOnlyLabel(values.endsAt, today)
            : "Bez ukončení"}
        </PickerTile>
      </Field>
    </>
  );
}
