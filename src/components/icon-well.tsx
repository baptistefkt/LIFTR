import { StyleSheet, View } from "react-native";
import { Icon, type IconName, type IconTone } from "@/components/icon";
import { colors, radius } from "@/theme";

type Props = {
  icon: IconName;
  /** `accent` highlights the one thing that matters on a screen. */
  tone?: "neutral" | "accent" | "warning" | "danger";
  size?: number;
  round?: boolean;
};

const TONE: Record<
  NonNullable<Props["tone"]>,
  { bg: string; icon: IconTone; border: string }
> = {
  neutral: {
    bg: colors.surfaceRaised,
    icon: "default",
    border: colors.hairline,
  },
  accent: {
    bg: colors.accentSoft,
    icon: "accent",
    border: colors.accentBorder,
  },
  warning: {
    bg: colors.warningSoft,
    icon: "warning",
    border: colors.warningBorder,
  },
  danger: {
    bg: colors.dangerSoft,
    icon: "danger",
    border: colors.dangerBorder,
  },
};

/** Rounded square that gives every icon the same footprint in rows and cards. */
export function IconWell({ icon, tone = "neutral", size = 36, round }: Props) {
  const t = TONE[tone];
  return (
    <View
      style={[
        styles.well,
        {
          width: size,
          height: size,
          borderRadius: round ? radius.full : radius.sm,
          backgroundColor: t.bg,
          borderColor: t.border,
        },
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} tone={t.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
