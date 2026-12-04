import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack as UIStack } from "@/components/stack";
import { Button } from "@/components/button";
import { SkeletonRows } from "@/components/skeleton";
import { ExperienceStep } from "@/components/onboarding/experience-step";
import { GoalsStep } from "@/components/onboarding/goals-step";
import { AvailabilityStep } from "@/components/onboarding/availability-step";
import { EquipmentStep } from "@/components/onboarding/equipment-step";
import { LimitationsStep } from "@/components/onboarding/limitations-step";
import { MeasurementsStep } from "@/components/onboarding/measurements-step";
import {
  parseTrainingProfileSection,
  trainingProfileSectionTitle,
  type TrainingGoal,
  type TrainingLevel,
  type TrainingProfileSection,
} from "@/domain/athlete-profile";
import { cacheAthleteProfile } from "@/domain/athlete-profile-store";
import {
  normalizeAvailableEquipment,
  type AvailableEquipment,
} from "@/domain/equipment";
import { useHydrateAthleteProfileCache } from "@/hooks/use-hydrate-athlete-profile-cache";
import { spacing } from "@/theme";
import { t } from "@/i18n";
import { useT } from "@/providers/i18n-provider";

const DEFAULT_SESSIONS = 3;

type Draft = {
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string;
  weekdays: number[];
  sessionsPerWeek: number;
  availableEquipment: AvailableEquipment[];
  limitations: string;
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
  measureTouched: boolean;
};

export default function TrainingProfileSectionScreen() {
  const { section: sectionParam } = useLocalSearchParams<{
    section?: string;
  }>();
  const section = parseTrainingProfileSection(sectionParam);
  const profile = useQuery(api.athleteProfiles.mine);
  const user = useQuery(api.users.currentUser);
  useHydrateAthleteProfileCache(profile);

  useEffect(() => {
    if (section == null) {
      router.back();
    }
  }, [section]);

  if (section == null) {
    return (
      <Screen>
        <SkeletonRows count={3} />
      </Screen>
    );
  }

  if (
    profile === undefined ||
    profile === null ||
    user === undefined ||
    user === null
  ) {
    return (
      <>
        <Stack.Screen
          options={{ title: trainingProfileSectionTitle(section) }}
        />
        <Screen>
          <SkeletonRows count={4} />
        </Screen>
      </>
    );
  }

  return (
    <TrainingProfileSectionEditor
      section={section}
      initial={{
        level: profile.level,
        primaryGoal: profile.primaryGoal,
        secondaryGoals: profile.secondaryGoals,
        customGoal: profile.customGoal ?? "",
        weekdays: profile.availableWeekdays,
        sessionsPerWeek: profile.sessionsPerWeek ?? DEFAULT_SESSIONS,
        availableEquipment: normalizeAvailableEquipment(
          profile.availableEquipment,
        ),
        limitations: profile.limitations ?? "",
        birthYear: profile.birthYear,
        weightKg: profile.weightKg,
        heightCm: profile.heightCm,
        measureTouched:
          profile.birthYear != null ||
          profile.weightKg != null ||
          profile.heightCm != null,
      }}
      units={user.units}
      onboardingStatus={profile.onboardingStatus}
    />
  );
}

function TrainingProfileSectionEditor({
  section,
  initial,
  units,
  onboardingStatus,
}: {
  section: TrainingProfileSection;
  initial: Draft;
  units: "metric" | "imperial";
  onboardingStatus: "pending" | "skipped" | "completed";
}) {
  const translate = useT();
  const saveStep = useMutation(api.athleteProfiles.saveStep);
  const completeOnboarding = useMutation(
    api.athleteProfiles.completeOnboarding,
  );

  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [primaryError, setPrimaryError] = useState<string | null>(null);

  function patchDraft(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function seedMeasurements(partial: {
    birthYear?: number | null;
    weightKg?: number | null;
    heightCm?: number | null;
  }) {
    setDraft((current) => ({
      ...current,
      measureTouched: true,
      birthYear:
        partial.birthYear !== undefined
          ? partial.birthYear
          : (current.birthYear ?? 1995),
      weightKg:
        partial.weightKg !== undefined
          ? partial.weightKg
          : (current.weightKg ?? 75),
      heightCm:
        partial.heightCm !== undefined
          ? partial.heightCm
          : (current.heightCm ?? 175),
    }));
  }

  async function save() {
    if (busy) return;

    if (section === "goals") {
      if (
        !draft.primaryGoal &&
        (draft.customGoal.trim() || draft.secondaryGoals.length > 0)
      ) {
        setPrimaryError(t("trainingProfile.primaryRequiredEdit"));
        return;
      }
    }

    setBusy(true);
    setPrimaryError(null);
    try {
      switch (section) {
        case "experience":
          if (draft.level) await saveStep({ level: draft.level });
          break;
        case "goals":
          if (draft.primaryGoal) {
            await saveStep({
              primaryGoal: draft.primaryGoal,
              secondaryGoals: draft.secondaryGoals,
              customGoal: draft.customGoal.trim() || undefined,
            });
          }
          break;
        case "availability":
          await saveStep({
            availableWeekdays: draft.weekdays,
            sessionsPerWeek: draft.sessionsPerWeek,
          });
          break;
        case "equipment":
          await saveStep({ availableEquipment: draft.availableEquipment });
          break;
        case "limitations":
          if (draft.limitations.trim()) {
            await saveStep({ limitations: draft.limitations.trim() });
          }
          break;
        case "measurements":
          if (draft.measureTouched) {
            await saveStep({
              ...(draft.birthYear != null
                ? { birthYear: draft.birthYear }
                : {}),
              ...(draft.weightKg != null ? { weightKg: draft.weightKg } : {}),
              ...(draft.heightCm != null ? { heightCm: draft.heightCm } : {}),
            });
          }
          break;
      }
      if (onboardingStatus !== "completed") {
        await completeOnboarding();
      }
      await cacheAthleteProfile({
        level: draft.level,
        primaryGoal: draft.primaryGoal,
        secondaryGoals: draft.secondaryGoals,
        customGoal: draft.customGoal.trim() || null,
        availableWeekdays: draft.weekdays,
        sessionsPerWeek: draft.sessionsPerWeek,
        availableEquipment: draft.availableEquipment,
        limitations: draft.limitations.trim() || null,
        birthYear: draft.birthYear,
        weightKg: draft.weightKg,
        heightCm: draft.heightCm,
      });
      router.back();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{ title: trainingProfileSectionTitle(section) }}
      />
      <Screen
        footer={
          <Button
            size="lg"
            label={translate("common.save")}
            loading={busy}
            onPress={() => {
              void save();
            }}
          />
        }
      >
        <UIStack style={styles.body}>
          {section === "experience" ? (
            <ExperienceStep
              value={draft.level}
              onChange={(level) => patchDraft({ level })}
            />
          ) : null}
          {section === "goals" ? (
            <GoalsStep
              primary={draft.primaryGoal}
              secondary={draft.secondaryGoals}
              customGoal={draft.customGoal}
              onPrimaryChange={(primaryGoal) => patchDraft({ primaryGoal })}
              onSecondaryChange={(secondaryGoals) =>
                patchDraft({ secondaryGoals })
              }
              onCustomGoalChange={(customGoal) => patchDraft({ customGoal })}
              primaryError={primaryError}
            />
          ) : null}
          {section === "availability" ? (
            <AvailabilityStep
              weekdays={draft.weekdays}
              sessionsPerWeek={draft.sessionsPerWeek}
              onWeekdaysChange={(weekdays) => patchDraft({ weekdays })}
              onSessionsChange={(sessionsPerWeek) =>
                patchDraft({ sessionsPerWeek })
              }
            />
          ) : null}
          {section === "equipment" ? (
            <EquipmentStep
              value={draft.availableEquipment}
              onChange={(availableEquipment) =>
                patchDraft({ availableEquipment })
              }
            />
          ) : null}
          {section === "limitations" ? (
            <LimitationsStep
              value={draft.limitations}
              onChange={(limitations) => patchDraft({ limitations })}
            />
          ) : null}
          {section === "measurements" ? (
            <MeasurementsStep
              birthYear={draft.birthYear}
              weightKg={draft.weightKg}
              heightCm={draft.heightCm}
              units={units}
              onBirthYearChange={(birthYear) =>
                seedMeasurements({ birthYear })
              }
              onWeightKgChange={(weightKg) => seedMeasurements({ weightKg })}
              onHeightCmChange={(heightCm) => seedMeasurements({ heightCm })}
              hint={translate("trainingProfile.measurementsHintEdit")}
            />
          ) : null}
        </UIStack>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingBottom: spacing.lg,
  },
});
