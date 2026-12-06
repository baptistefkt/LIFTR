import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Icon, icons } from "@/components/icon";
import { Pill } from "@/components/pill";
import { Text } from "@/components/text";
import { formatRelativeDay } from "@/lib/format";
import { formatWeekdaysShort } from "@/lib/weekdays";
import {
  normalizeScheduleMode,
  type ScheduleMode,
} from "@/lib/schedule-mode";
import { useT } from "@/providers/i18n-provider";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  name: string;
  exerciseCount: number;
  sessionNames: string[];
  scheduleMode: ScheduleMode;
  weekdays: number[];
  lastCompletedAt?: number | null;
  active?: boolean;
  onPress: () => void;
};

/** Dense program overview — session names preview, not a duplicate session count. */
export function ProgramCard({
  name,
  exerciseCount,
  sessionNames,
  scheduleMode,
  weekdays,
  lastCompletedAt,
  active = true,
  onPress,
}: Props) {
  const t = useT();
  const preview =
    sessionNames.length === 0
      ? t("programCard.noSessions")
      : sessionNames.length <= 3
        ? sessionNames.join(" · ")
        : `${sessionNames.slice(0, 3).join(" · ")} ${t("programCard.moreSessions", { count: sessionNames.length - 3 })}`;
  const mode = normalizeScheduleMode(scheduleMode);
  const weekdaysLabel = formatWeekdaysShort(weekdays);
  const scheduleLabel =
    mode === "weekly"
      ? (weekdaysLabel ?? t("schedule.weekly"))
      : t("schedule.rotation");
  const trainedLabel =
    lastCompletedAt != null
      ? t("programCard.lastTrained", {
          when: formatRelativeDay(lastCompletedAt),
        })
      : t("programCard.notTrained");

  return (
    <Card
      tone={active ? "raised" : "default"}
      onPress={onPress}
      accessibilityLabel={
        active
          ? t("programCard.a11yActive", { name })
          : t("programCard.a11yInactive", { name })
      }
      style={[styles.card, !active && styles.cardInactive]}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text
            style={[styles.title, !active && styles.titleInactive]}
            numberOfLines={2}
          >
            {name}
          </Text>
        </View>
        <Icon name={icons.chevronRight} size={14} tone="muted" />
      </View>

      <Text
        style={[styles.preview, !active && styles.previewInactive]}
        numberOfLines={2}
      >
        {preview}
      </Text>

      <View style={[styles.meta, !active && styles.metaInactive]}>
        <Pill
          label={
            exerciseCount === 0
              ? t("programCard.noExercises")
              : t("programCard.exerciseCount", { count: exerciseCount })
          }
        />
        <Pill
          label={scheduleLabel}
          tone={active && mode === "weekly" ? "accent" : "neutral"}
        />
      </View>

      <View style={[styles.footer, !active && styles.footerInactive]}>
        <Icon name={icons.clock} size={14} tone="muted" />
        <Text variant="caption" style={styles.footerText}>
          {trainedLabel}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
  },
  cardInactive: {
    opacity: 0.55,
    borderStyle: "dashed",
    borderColor: colors.hairlineStrong,
    borderWidth: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  title: {
    fontFamily: typography.family.bold,
    fontSize: typography.size.title,
    lineHeight: typography.size.title + 4,
    letterSpacing: typography.tracking.snug,
    color: colors.text,
  },
  titleInactive: {
    color: colors.textSecondary,
  },
  preview: {
    fontFamily: typography.family.medium,
    fontSize: typography.size.body,
    lineHeight: typography.size.body + 4,
    color: colors.textSecondary,
  },
  previewInactive: {
    color: colors.textMuted,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  metaInactive: {
    opacity: 0.9,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  footerInactive: {
    opacity: 0.85,
  },
  footerText: {
    flex: 1,
  },
});
