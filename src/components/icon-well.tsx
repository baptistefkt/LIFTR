import { StyleSheet, View } from "react-native";
import { Icon, type IconName, type IconTone } from "@/components/icon";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius } from "@/theme";

type Props = {
  icon: IconName;
  /** `accent` highlights the one thing that matters on a screen. */
  tone?: "neutral" | "accent" | "warning" | "danger";
  size?: number;
  round?: boolean;
};

function wellTone(
  colors: ColorTokens,
  tone: NonNullable<Props["tone"]>,
): { bg: string; icon: IconTone; border: string } {
  switch (tone) {
    case "neutral":
      return {
        bg: colors.surfaceRaised,
        icon: "default",
        border: colors.hairline,
      };
    case "accent":
      return {
        bg: colors.accentSoft,
        icon: "accent",
        border: colors.accentBorder,
      };
    case "warning":
      return {
        bg: colors.warningSoft,
        icon: "warning",
        border: colors.warningBorder,
      };
    case "danger":
      return {
        bg: colors.dangerSoft,
        icon: "danger",
        border: colors.dangerBorder,
      };
  }
}

/** Rounded square that gives every icon the same footprint in rows and cards. */
export function IconWell({ icon, tone = "neutral", size = 36, round }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const t = wellTone(colors, tone);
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

function createStyles(_colors: ColorTokens) {
  return {
    well: {
      alignItems: "center" as const,
      justifyContent: "center" as const,
      borderCurve: "continuous" as const,
      borderWidth: StyleSheet.hairlineWidth,
    },
  };
}