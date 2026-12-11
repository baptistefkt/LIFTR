import { View } from "react-native";
import type { ColorTokens } from "@/providers/theme-provider";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Chip } from "@/components/chip";
import { TextField } from "@/components/text-field";
import {
  goalLabel,
  TRAINING_GOAL_OPTIONS,
  type TrainingGoal,
} from "@/domain/athlete-profile";
import { useThemedStyles, spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  primary: TrainingGoal | null;
  secondary: TrainingGoal[];
  customGoal: string;
  onPrimaryChange: (goal: TrainingGoal) => void;
  onSecondaryChange: (goals: TrainingGoal[]) => void;
  onCustomGoalChange: (value: string) => void;
  primaryError?: string | null;
};

export function GoalsStep({
  primary,
  secondary,
  customGoal,
  onPrimaryChange,
  onSecondaryChange,
  onCustomGoalChange,
  primaryError,
}: Props) {
  const styles = useThemedStyles(createStyles);
  const t = useT();

  function toggleSecondary(goal: TrainingGoal) {
    if (goal === primary) return;
    if (secondary.includes(goal)) {
      onSecondaryChange(secondary.filter((g) => g !== goal));
    } else {
      onSecondaryChange([...secondary, goal]);
    }
  }

  function selectPrimary(goal: TrainingGoal) {
    onPrimaryChange(goal);
    if (secondary.includes(goal)) {
      onSecondaryChange(secondary.filter((g) => g !== goal));
    }
  }

  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">{t("onboarding.goalsTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.goalsBody")}</Text>
      </Stack>

      <Stack gap="xs">
        <Text variant="eyebrow">{t("onboarding.primary")}</Text>
        <View style={styles.chips}>
          {TRAINING_GOAL_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={goalLabel(option.value)}
              selected={primary === option.value}
              onPress={() => selectPrimary(option.value)}
            />
          ))}
        </View>
        {primaryError ? (
          <Text variant="caption" style={styles.error}>
            {primaryError}
          </Text>
        ) : null}
      </Stack>

      <Stack gap="xs">
        <Text variant="eyebrow">{t("onboarding.secondary")}</Text>
        <View style={styles.chips}>
          {TRAINING_GOAL_OPTIONS.filter((option) => option.value !== primary).map(
            (option) => (
              <Chip
                key={option.value}
                label={goalLabel(option.value)}
                selected={secondary.includes(option.value)}
                onPress={() => toggleSecondary(option.value)}
              />
            ),
          )}
        </View>
      </Stack>

      <TextField
        label={t("onboarding.customGoal")}
        value={customGoal}
        onChangeText={onCustomGoalChange}
        placeholder={t("onboarding.customGoalPlaceholder")}
        maxLength={80}
      />
    </Stack>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  chips: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: spacing.sm,
  },
  error: {
    color: colors.danger,
  },
};
}