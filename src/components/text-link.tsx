import { Pressable, StyleSheet } from "react-native";
import { Link, type Href } from "expo-router";
import { Text } from "@/components/text";
import { colors, typography } from "@/theme";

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

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    paddingVertical: 8,
  },
  center: {
    textAlign: "center",
  },
  link: {
    color: colors.accent,
    fontFamily: typography.family.bold,
  },
});
