import { StyleSheet } from "react-native";
import * as Haptics from "@/lib/haptics";
import { Card } from "@/components/card";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import {
  levelDescription,
  levelLabel,
  TRAINING_LEVEL_OPTIONS,
  type TrainingLevel,
} from "@/domain/athlete-profile";
import { spacing, typography } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  value: TrainingLevel | null;
  onChange: (level: TrainingLevel) => void;
};

/** Exclusive choice cards — selected uses Card `accent` tone (soft fill + accent border). */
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
            <Card
              key={option.value}
              tone={selected ? "accent" : "raised"}
              accessibilityLabel={levelLabel(option.value)}
              accessibilityState={{ selected }}
              onPress={() => {
                void Haptics.selectionAsync();
                onChange(option.value);
              }}
              style={[styles.card, !selected && styles.cardIdle]}
            >
              <Text
                variant="heading"
                style={selected ? styles.labelSelected : undefined}
              >
                {levelLabel(option.value)}
              </Text>
              <Text variant="caption">{levelDescription(option.value)}</Text>
            </Card>
          );
        })}
      </Stack>
    </Stack>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xxs,
  },
  /** Match selected 2px outline width so choosing an option doesn’t shift layout. */
  cardIdle: {
    borderWidth: 2,
    borderColor: "transparent",
  },
  labelSelected: {
    fontFamily: typography.family.bold,
  },
});
