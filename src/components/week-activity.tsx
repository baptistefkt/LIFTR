import { StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Stack } from "@/components/stack";
import type { WeekDayActivity } from "@/db/repositories";
import { colors, spacing } from "@/theme";

type Props = {
  days: WeekDayActivity[];
};

export function WeekActivity({ days }: Props) {
  return (
    <Stack horizontal gap="xs" style={styles.row}>
      {days.map((day) => (
        <View key={day.dayStart} style={styles.day}>
          <Text
            variant="caption"
            style={[styles.label, day.isToday && styles.todayLabel]}
          >
            {day.label}
          </Text>
          <View
            style={[
              styles.dot,
              day.trained && styles.dotTrained,
              day.isToday && !day.trained && styles.dotToday,
            ]}
          />
        </View>
      ))}
    </Stack>
  );
}

const styles = StyleSheet.create({
  row: {
    justifyContent: "space-between",
  },
  day: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xxs,
  },
  label: {
    textTransform: "uppercase",
  },
  todayLabel: {
    color: colors.primary,
  },
  dot: {
    width: spacing.md,
    height: spacing.md,
    borderRadius: spacing.md,
    backgroundColor: colors.bgMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dotTrained: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotToday: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
});
