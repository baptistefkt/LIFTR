import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { WeekdayPicker } from "@/components/weekday-picker";
import { Stepper } from "@/components/stepper";

type Props = {
  weekdays: number[];
  sessionsPerWeek: number;
  onWeekdaysChange: (days: number[]) => void;
  onSessionsChange: (count: number) => void;
};

export function AvailabilityStep({
  weekdays,
  sessionsPerWeek,
  onWeekdaysChange,
  onSessionsChange,
}: Props) {
  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">When can you train?</Text>
        <Text variant="bodySecondary">
          Mark the days you usually have available. You can still start any
          session off-plan later.
        </Text>
      </Stack>

      <Stack gap="xs">
        <Text variant="eyebrow">Available days</Text>
        <WeekdayPicker value={weekdays} onChange={onWeekdaysChange} />
      </Stack>

      <Stepper
        label="Sessions per week"
        value={sessionsPerWeek}
        onChange={onSessionsChange}
        min={1}
        max={14}
        variant="tile"
      />
    </Stack>
  );
}
