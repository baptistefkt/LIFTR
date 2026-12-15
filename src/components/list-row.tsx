import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Icon, icons, type IconName } from "@/components/icon";
import { IconWell } from "@/components/icon-well";
import { Card } from "@/components/card";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing, typography } from "@/theme";

type RowProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  right?: ReactNode;
  /**
   * Keep `right` outside the row press target so nested controls
   * (add badge, switch) don't fire `onPress`.
   */
  rightOutside?: boolean;
  /** Convenience: renders the icon in a neutral well. */
  icon?: IconName;
  iconTone?: "neutral" | "accent" | "warning" | "danger";
  /** Custom leading element (overrides `icon`). */
  leading?: ReactNode;
  /**
   * Optional slot after the copy block (e.g. exercise thumb).
   * Sits before `right` / chevron.
   */
  trailing?: ReactNode;
  showChevron?: boolean;
  last?: boolean;
  accessibilityLabel?: string;
};

const WELL = 36;

/** A card that groups rows, separated by inset hairlines. */
export function ListGroup({ children }: { children: ReactNode }) {
  return (
    <Card padded={false}>
      {children}
    </Card>
  );
}

export function ListRow({
  title,
  subtitle,
  onPress,
  onLongPress,
  right,
  rightOutside = false,
  icon,
  iconTone,
  leading,
  trailing,
  showChevron,
  last,
  accessibilityLabel,
}: RowProps) {
  const styles = useThemedStyles(createStyles);
  const interactive = !!onPress || !!onLongPress;
  const chevron = showChevron ?? !!onPress;
  const lead = leading ?? (icon ? <IconWell icon={icon} tone={iconTone} size={WELL} /> : null);
  const inset = lead ? spacing.md + WELL + spacing.sm : spacing.md;
  const rightNode =
    right != null && right !== false ? (
      typeof right === "string" || typeof right === "number" ? (
        <Text variant="label" tabular>
          {right}
        </Text>
      ) : (
        right
      )
    ) : null;

  const main = (
    <>
      {lead ? <View style={styles.leading}>{lead}</View> : null}
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {!rightOutside ? rightNode : null}
      {chevron ? (
        <Icon name={icons.chevronRight} size={14} tone="muted" />
      ) : null}
    </>
  );

  return (
    <View>
      <View style={styles.row}>
        {interactive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            onPress={onPress}
            onLongPress={onLongPress}
            delayLongPress={350}
            style={({ pressed }) => [
              styles.main,
              pressed ? styles.pressed : null,
            ]}
          >
            {main}
          </Pressable>
        ) : (
          <View style={styles.main}>{main}</View>
        )}
        {rightOutside ? rightNode : null}
      </View>
      {!last ? <View style={[styles.separator, { marginLeft: inset }]} /> : null}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    row: {
      minHeight: 60,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
    },
    main: {
      flex: 1,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
      minWidth: 0,
      borderRadius: 8,
    },
    title: {
      fontSize: typography.size.body,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.hairline,
    },
    pressed: {
      backgroundColor: colors.surfaceRaised,
    },
    leading: {
      width: WELL,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    copy: {
      flex: 1,
      gap: 2,
      minWidth: 0,
    },
  };
}
