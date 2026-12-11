import { StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Icon, icons } from "@/components/icon";
import type { WeekDayActivity } from "@/db/repositories";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, typography, useThemedStyles } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  days: WeekDayActivity[];
};

const DOT = 32;

export function WeekActivity({ days }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row} accessibilityRole="summary">
      {days.map((day) => (
        <View key={day.dayStart} style={styles.day}>
          <Text
            style={[styles.label, day.isToday && styles.todayLabel]}
          >
            {day.label.slice(0, 1)}
          </Text>
          <View
            accessibilityLabel={`${day.label}${day.trained ? t("home.weekActivity.trainedSuffix") : ""}${day.isToday ? t("home.weekActivity.todaySuffix") : ""}`}
            style={[
              styles.dot,
              day.trained && styles.dotTrained,
              day.isToday && !day.trained && styles.dotToday,
            ]}
          >
            {day.trained ? (
              <Icon name={icons.checkmark} size={14} tone="onAccent" />
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  row: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    gap: spacing.xs,
  },
  day: {
    flex: 1,
    alignItems: "center" as const,
    gap: spacing.xs,
  },
  label: {
    fontFamily: typography.family.semibold,
    fontSize: typography.size.caption,
    color: colors.textMuted,
  },
  todayLabel: {
    color: colors.accent,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  dotTrained: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  dotToday: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.accentBorder,
  },
  };
}
