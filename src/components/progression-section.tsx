import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Icon, icons, type IconName } from "@/components/icon";
import { Pill } from "@/components/pill";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import type { GamificationSummary } from "@/db/achievements";
import {
  BADGES,
  type BadgeGroup,
  type LevelProgress,
} from "@/domain/gamification/achievements";
import { badgeTitle } from "@/domain/gamification/format";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, useThemedStyles } from "@/theme";

const GROUPS: BadgeGroup[] = ["sessions", "records", "streak", "warmup", "volume"];

const GROUP_ICON: Record<BadgeGroup, IconName> = {
  sessions: icons.dumbbell,
  volume: icons.chart,
  records: icons.trophy,
  streak: icons.flame,
  warmup: icons.sparkles,
};

const TIER_TONE = {
  bronze: "warning",
  silver: "neutral",
  gold: "accent",
} as const;

function compact(value: number): string {
  if (value < 1000) return String(Math.round(value));
  const k = Math.round(value / 100) / 10;
  return `${k}k`;
}

/** Thin XP bar with a one-line caption. Compact enough for the profile header. */
export function LevelBar({ level }: { level: LevelProgress }) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const percent = Math.round(level.fraction * 100);
  return (
    <Stack gap="xs">
      <View style={styles.levelCaption}>
        <Text variant="label" style={styles.levelTitle}>
          {t("gamification.level", { level: level.level })}
        </Text>
        <Text variant="caption" tabular>
          {t("gamification.xpToNext", {
            xp: level.nextLevelXp - level.xp,
            next: level.level + 1,
          })}
        </Text>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
    </Stack>
  );
}

type Props = {
  summary: GamificationSummary;
};

/** Full achievements view: badges by category, then exercise mastery. */
export function AchievementsContent({ summary }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const { mastery, unlocked, stats } = summary;
  const unlockedIds = new Set(unlocked.map((u) => u.id));

  return (
    <Stack gap="lg">
      <Card style={styles.levelCard}>
        <LevelBar level={summary.level} />
      </Card>

      {GROUPS.map((group) => {
        const badges = BADGES.filter((badge) => badge.group === group);
        const done = badges.filter((badge) => unlockedIds.has(badge.id)).length;
        // Thresholds ascend, so the first locked badge is the next target.
        const next = badges.find((badge) => !unlockedIds.has(badge.id));
        const nextValue = next ? next.value(stats) : 0;
        return (
          <Stack key={group} gap="xs">
            <View style={styles.groupHeader}>
              <Text variant="eyebrow">{t(`gamification.group.${group}`)}</Text>
              <Text variant="caption" tabular>
                {done}/{badges.length}
              </Text>
            </View>
            {next ? (
              <Text variant="caption">
                {t(`gamification.next.${group}`, {
                  remaining: Math.max(
                    0,
                    next.threshold - nextValue,
                  ).toLocaleString(),
                  target: next.threshold.toLocaleString(),
                })}
              </Text>
            ) : (
              <Text variant="caption">{t("gamification.groupComplete")}</Text>
            )}
            <View style={styles.grid}>
              {badges.map((badge) => {
                const earned = unlockedIds.has(badge.id);
                const isNext = next?.id === badge.id;
                const fraction = Math.min(1, nextValue / badge.threshold);
                return (
                  <View
                    key={badge.id}
                    style={[
                      styles.tile,
                      earned
                        ? styles.tileEarned
                        : isNext
                          ? styles.tileNext
                          : styles.tileLocked,
                    ]}
                    accessibilityLabel={`${badgeTitle(badge.id)}${earned ? "" : t("gamification.locked")}`}
                  >
                    {earned ? (
                      <View style={styles.checkBadge}>
                        <Icon
                          name={icons.checkmark}
                          size={10}
                          tone="strong"
                        />
                      </View>
                    ) : null}
                    <Icon
                      name={GROUP_ICON[group]}
                      size={26}
                      tone={earned ? "onAccent" : isNext ? "accent" : "muted"}
                    />
                    <Text
                      variant="caption"
                      numberOfLines={2}
                      style={[
                        styles.tileLabel,
                        earned && styles.tileLabelEarned,
                        !earned && !isNext && styles.tileLabelLocked,
                      ]}
                    >
                      {badgeTitle(badge.id)}
                    </Text>
                    {isNext ? (
                      <View style={styles.tileProgress}>
                        <View style={styles.tileTrack}>
                          <View
                            style={[
                              styles.fill,
                              { width: `${Math.round(fraction * 100)}%` },
                            ]}
                          />
                        </View>
                        <Text variant="caption" tabular style={styles.tileCount}>
                          {compact(nextValue)}/{compact(badge.threshold)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </Stack>
        );
      })}

      {mastery.length > 0 ? (
        <Stack gap="xs">
          <Text variant="eyebrow">{t("gamification.mastery")}</Text>
          <Card>
            <Stack gap="sm">
              {mastery.slice(0, 10).map((item) => (
                <View key={item.exerciseId} style={styles.masteryRow}>
                  <View style={styles.flex}>
                    <Text numberOfLines={1}>
                      {exerciseDisplayName(item.exerciseName, item.origin)}
                    </Text>
                    <Text variant="caption" tabular>
                      {t("gamification.masteryDetail", {
                        sessions: item.sessions,
                        prs: item.prs,
                      })}
                    </Text>
                  </View>
                  {item.tier !== "none" ? (
                    <Pill
                      tone={TIER_TONE[item.tier]}
                      label={t(`gamification.tier.${item.tier}`)}
                    />
                  ) : null}
                </View>
              ))}
            </Stack>
          </Card>
        </Stack>
      ) : null}
    </Stack>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  flex: { flex: 1, gap: 2, minWidth: 0 },
  levelCard: { borderColor: colors.accentBorder },
  levelCaption: {
    flexDirection: "row" as const,
    alignItems: "baseline" as const,
    justifyContent: "space-between" as const,
    gap: spacing.sm,
  },
  levelTitle: { color: colors.accent },
  track: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    overflow: "hidden" as const,
  },
  fill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  groupHeader: {
    flexDirection: "row" as const,
    alignItems: "baseline" as const,
    justifyContent: "space-between" as const,
  },
  grid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: spacing.xs,
  },
  tile: {
    // Fixed width + shared min height keeps every tile the same size,
    // including a short last row and the tile that carries a progress bar.
    width: "31%",
    minHeight: 112,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderCurve: "continuous" as const,
    backgroundColor: colors.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  // Unlocked: solid accent fill so it reads as "owned" at a glance.
  tileEarned: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  // Next target: outlined in accent with progress inside.
  tileNext: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  // Further away: faded and flat.
  tileLocked: {
    opacity: 0.45,
    borderStyle: "dashed" as const,
  },
  checkBadge: {
    position: "absolute" as const,
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  tileLabelEarned: {
    color: colors.accentText,
    fontWeight: "700" as const,
  },
  tileProgress: { alignSelf: "stretch" as const, gap: 2 },
  tileTrack: {
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.hairlineStrong,
    overflow: "hidden" as const,
  },
  tileCount: { textAlign: "center" as const, color: colors.accent },
  tileLabel: { textAlign: "center" as const },
  tileLabelLocked: { color: colors.textMuted },
  masteryRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
  },
  };
}
