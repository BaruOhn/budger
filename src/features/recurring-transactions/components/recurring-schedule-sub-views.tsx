import type { FormSubView } from "@/components/modals/FormModal";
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
 * Vrátí dílčí pohledy okna s výběrem opakování a obou dat. Po výběru
 * zavolají `onPicked` s chybami polí, které výběr opravil.
 */
export function getRecurringScheduleSubViews(
  schedule: RecurringScheduleState,
  onPicked: (clearedErrors: ScheduleErrorField[]) => void,
): Record<RecurringScheduleView, FormSubView> {
  const { saved, today, values, minimumEndDate } = schedule;

  return {
    frequency: {
      title: "Opakování",
      content: (
        <OptionList
          ariaLabel="Opakování"
          options={RECURRENCE_FREQUENCY_OPTIONS}
          value={values.frequency}
          onChange={(value) => {
            schedule.setFrequency(value);
            onPicked(DATE_ERRORS);
          }}
        />
      ),
    },
    nextDate: {
      title: "Vybrat datum",
      content: (
        <Calendar
          today={today}
          value={values.nextDate}
          // Uložený plán může mít termín v minulosti, dokud ho uživatel nezmění.
          min={saved ? undefined : today}
          onSelect={(value) => {
            schedule.setNextDate(value);
            onPicked(DATE_ERRORS);
          }}
        />
      ),
    },
    endsAt: {
      title: "Vybrat datum",
      content: (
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
      ),
    },
  };
}
