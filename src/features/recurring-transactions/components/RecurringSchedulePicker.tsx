import Calendar from "@/components/ui/Calendar";
import OptionList from "@/components/ui/OptionList";

import { RECURRENCE_FREQUENCY_OPTIONS } from "../constants";
import type {
  RecurringScheduleErrors,
  RecurringScheduleView,
} from "../recurring-schedule-form";
import type { RecurringScheduleState } from "../use-recurring-schedule";

type ScheduleErrorField = keyof RecurringScheduleErrors;

// Opakování a termín mění i nejdřívější datum ukončení, proto ruší obě chyby.
const DATE_ERRORS: ScheduleErrorField[] = ["nextDate", "endsAt"];

/**
 * Vykreslí dílčí pohled okna s výběrem opakování nebo data. Po výběru
 * zavolá `onPicked` s chybami polí, které výběr opravil.
 */
export default function RecurringSchedulePicker({
  view,
  schedule,
  onPicked,
}: {
  view: RecurringScheduleView;
  schedule: RecurringScheduleState;
  onPicked: (clearedErrors: ScheduleErrorField[]) => void;
}) {
  const { saved, today, values, minimumEndDate } = schedule;

  if (view === "frequency") {
    return (
      <OptionList
        ariaLabel="Opakování"
        options={RECURRENCE_FREQUENCY_OPTIONS}
        value={values.frequency}
        onChange={(value) => {
          schedule.setFrequency(value);
          onPicked(DATE_ERRORS);
        }}
      />
    );
  }

  if (view === "nextDate") {
    // Uložený plán může mít termín v minulosti, dokud ho uživatel nezmění.
    return (
      <Calendar
        today={today}
        value={values.nextDate}
        min={saved ? undefined : today}
        onSelect={(value) => {
          schedule.setNextDate(value);
          onPicked(DATE_ERRORS);
        }}
      />
    );
  }

  return (
    <Calendar
      today={today}
      value={values.endsAt}
      min={minimumEndDate}
      onSelect={(value) => {
        schedule.setEndsAt(value);
        onPicked(["endsAt"]);
      }}
      onClear={() => {
        schedule.setEndsAt("");
        onPicked(["endsAt"]);
      }}
      clearLabel="Bez ukončení"
    />
  );
}
