import { Pressable, StyleSheet } from "react-native";
import * as Haptics from "@/lib/haptics";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import {
  levelDescription,
  levelLabel,
  TRAINING_LEVEL_OPTIONS,
  type TrainingLevel,
} from "@/domain/athlete-profile";
import { colors, radius, spacing, typography } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  value: TrainingLevel | null;
  onChange: (level: TrainingLevel) => void;
};

export function ExperienceStep({ value, onChange }: Props) {
  const t = useT();
  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">{t("onboarding.experienceTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.experienceBody")}</Text>
      </Stack>
      <Stack gap="sm">
        {TRAINING_LEVEL_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                void Haptics.selectionAsync();
                onChange(option.value);
              }}
              style={[styles.card, selected && styles.cardSelected]}
            >
              <Text style={[styles.label, selected && styles.labelSelected]}>
                {levelLabel(option.value)}
              </Text>
              <Text
                variant="caption"
                style={selected ? styles.descSelected : undefined}
              >
                {levelDescription(option.value)}
              </Text>
            </Pressable>
          );
        })}
      </Stack>
    </Stack>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xxs,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: "transparent",
  },
  cardSelected: {
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  label: {
    fontFamily: typography.family.semibold,
    fontSize: typography.size.body,
    color: colors.text,
  },
  labelSelected: {
    fontFamily: typography.family.bold,
  },
  descSelected: {
    color: colors.textSecondary,
  },
});
