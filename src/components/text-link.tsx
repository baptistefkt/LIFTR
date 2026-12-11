import { Pressable } from "react-native";
import { Link, type Href } from "expo-router";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, typography } from "@/theme";

type Props = {
  href: Href;
  label: string;
  /** Muted lead-in rendered before the link, e.g. "New here?". */
  prefix?: string;
  /** Replace the current screen instead of pushing a new one. */
  replace?: boolean;
};

/** Inline accent link, optionally preceded by muted text. */
export function TextLink({ href, label, prefix, replace }: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <Link href={href} replace={replace} asChild>
      <Pressable accessibilityRole="link" hitSlop={8} style={styles.row}>
        <Text variant="bodySecondary" style={styles.center}>
          {prefix ? `${prefix} ` : ""}
          <Text style={styles.link}>{label}</Text>
        </Text>
      </Pressable>
    </Link>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    row: {
      alignItems: "center" as const,
      paddingVertical: 8,
    },
    center: {
      textAlign: "center" as const,
    },
    link: {
      color: colors.accent,
      fontFamily: typography.family.bold,
    },
  };
}