import { View } from "react-native";
import { Button } from "@/components/button";
import { ExerciseDemo } from "@/components/exercise-demo";
import { Pill } from "@/components/pill";
import { Sheet } from "@/components/sheet";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { exerciseMediaSource } from "@/data/exercise-media";
import { libraryRequiredEquipment } from "@/data/library";
import { exerciseEquipmentNeeds } from "@/lib/exercise-rank";
import type { Exercise } from "@/db/repositories";
import {
  equipmentDisplayName,
  exerciseDisplayName,
  muscleDisplayName,
} from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, useThemedStyles } from "@/theme";

type Props = {
  exercise: Exercise | null;
  selectedCount: number;
  onDismiss: () => void;
  onToggle: () => void;
};

function parseMuscleGroups(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const groups = JSON.parse(raw) as unknown;
    if (Array.isArray(groups) && groups.length > 0) {
      return groups.map(String);
    }
  } catch {
    // Malformed muscle list — skip it.
  }
  return [];
}

/**
 * Browse-time exercise detail overlay. Sheet (not a route) so the add-exercise
 * flow keeps its list/selection context underneath.
 */
export function ExerciseDetailSheet({
  exercise,
  selectedCount,
  onDismiss,
  onToggle,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const visible = exercise != null;
  const name = exercise
    ? exerciseDisplayName(exercise.name, exercise.origin)
    : "";
  const demo = exercise ? exerciseMediaSource(exercise.name) : null;
  const muscles = exercise ? parseMuscleGroups(exercise.muscle_groups) : [];
  const equipment = exercise
    ? exerciseEquipmentNeeds(
        exercise.equipment,
        libraryRequiredEquipment(exercise.name),
      )
    : [];
  const onSession = selectedCount > 0;

  return (
    <Sheet visible={visible} onDismiss={onDismiss} size="full">
      {exercise ? (
        <Stack gap="lg">
          {demo ? (
            <View style={styles.demo}>
              <ExerciseDemo
                source={demo}
                size="lg"
                accessibilityLabel={name}
              />
            </View>
          ) : null}

          <Stack gap="sm">
            <Text variant="title">{name}</Text>
            <View style={styles.meta}>
              {exercise.origin === "custom" ? (
                <Pill label={t("common.custom")} />
              ) : null}
              <Pill
                label={
                  exercise.tracking_mode === "duration"
                    ? t("common.timed")
                    : t("sessionEdit.trackingReps")
                }
                tone="accent"
              />
              {onSession ? (
                <Pill
                  label={
                    selectedCount > 1
                      ? t("library.onSessionCount", { count: selectedCount })
                      : t("library.onSession")
                  }
                  tone="accent"
                  solid
                />
              ) : null}
            </View>
          </Stack>

          <Stack gap="xs">
            <Text variant="label">{t("library.detailEquipment")}</Text>
            {equipment.length > 0 ? (
              <View style={styles.tags}>
                {equipment.map((item) => (
                  <Pill key={item} label={equipmentDisplayName(item)} />
                ))}
              </View>
            ) : (
              <Text variant="bodySecondary">
                {t("library.detailEquipmentEmpty")}
              </Text>
            )}
          </Stack>

          <Stack gap="xs">
            <Text variant="label">{t("library.detailMuscles")}</Text>
            {muscles.length > 0 ? (
              <View style={styles.tags}>
                {muscles.map((muscle) => (
                  <Pill key={muscle} label={muscleDisplayName(muscle)} />
                ))}
              </View>
            ) : (
              <Text variant="bodySecondary">
                {t("library.detailMusclesEmpty")}
              </Text>
            )}
          </Stack>

          <Button
            size="lg"
            label={
              onSession
                ? t("library.removeFromSession")
                : t("library.addToSession")
            }
            variant={onSession ? "secondary" : "primary"}
            onPress={onToggle}
          />
        </Stack>
      ) : null}
    </Sheet>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    demo: {
      alignItems: "center" as const,
    },
    meta: {
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: spacing.xs,
    },
    tags: {
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: spacing.xs,
    },
  };
}
