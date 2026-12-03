import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { WeekdayPicker } from "@/components/weekday-picker";
import { Stepper } from "@/components/stepper";
import { useT } from "@/providers/i18n-provider";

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
  const t = useT();
  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">{t("onboarding.availabilityTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.availabilityBody")}</Text>
      </Stack>

      <Stack gap="xs">
        <Text variant="eyebrow">{t("onboarding.availableDays")}</Text>
        <WeekdayPicker value={weekdays} onChange={onWeekdaysChange} />
      </Stack>

      <Stepper
        label={t("onboarding.sessionsPerWeek")}
        value={sessionsPerWeek}
        onChange={onSessionsChange}
        min={1}
        max={14}
        variant="tile"
      />
    </Stack>
  );
}
