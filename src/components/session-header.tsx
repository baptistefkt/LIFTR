import { View } from "react-native";
import { IconButton } from "@/components/icon-button";
import { icons } from "@/components/icon";
import { SegmentedProgress } from "@/components/segmented-progress";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { useT } from "@/providers/i18n-provider";
import { useThemedStyles, spacing, touchTarget } from "@/theme";

type Props = {
  title?: string;
  progress: number[];
  progressTone?: "accent" | "neutral";
  /** Position in the current block, under the left end of the bar. */
  position?: string;
  /** Extra info under the right end of the bar. */
  detail?: string;
  onList: () => void;
  onPause?: () => void;
  onLeave: () => void;
};

/** Live-session header. Warm-up and working sets share this one layout. */
export function SessionHeader({
  title,
  progress,
  progressTone,
  position,
  detail,
  onList,
  onPause,
  onLeave,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  return (
    <Stack gap="sm">
      <View style={styles.bar}>
        <IconButton
          icon={icons.list}
          label={t("session.list")}
          variant="filled"
          onPress={onList}
        />
        <Text variant="title" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {onPause ? (
          <IconButton
            icon={icons.pause}
            label={t("session.pause")}
            variant="filled"
            onPress={onPause}
          />
        ) : null}
        <IconButton
          icon={icons.close}
          label={t("session.leave")}
          variant="filled"
          tone="default"
          onPress={onLeave}
        />
      </View>
      <Stack gap="xs">
        <SegmentedProgress segments={progress} tone={progressTone} />
        {position ? (
          <View style={styles.meta}>
            <Text variant="label" tabular style={styles.position}>
              {position}
            </Text>
            <Text variant="label" tabular>
              {detail}
            </Text>
          </View>
        ) : null}
      </Stack>
    </Stack>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    bar: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.xs,
      minHeight: touchTarget,
    },
    title: {
      flex: 1,
      marginLeft: spacing.xxs,
    },
    meta: {
      flexDirection: "row" as const,
      justifyContent: "space-between" as const,
    },
    position: {
      color: colors.text,
    },
  };
}
