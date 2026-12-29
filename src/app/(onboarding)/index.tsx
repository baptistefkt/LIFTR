import { useMemo, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { SegmentedProgress } from "@/components/segmented-progress";
import { WelcomeStep } from "@/components/onboarding/welcome-step";
import { ExperienceStep } from "@/components/onboarding/experience-step";
import { GoalsStep } from "@/components/onboarding/goals-step";
import { AvailabilityStep } from "@/components/onboarding/availability-step";
import { EquipmentStep } from "@/components/onboarding/equipment-step";
import { LimitationsStep } from "@/components/onboarding/limitations-step";
import { MeasurementsStep } from "@/components/onboarding/measurements-step";
import {
  ONBOARDING_STEPS,
  type TrainingGoal,
  type TrainingLevel,
} from "@/domain/athlete-profile";
import { cacheAthleteProfile } from "@/domain/athlete-profile-store";
import {
  normalizeAvailableEquipment,
  type AvailableEquipment,
} from "@/domain/equipment";
import { HOME_HREF } from "@/lib/onboarding-gate";
import { useHydrateAthleteProfileCache } from "@/hooks/use-hydrate-athlete-profile-cache";
import { useThemedStyles, spacing, typography } from "@/theme";
import { t } from "@/i18n";
import { useT } from "@/providers/i18n-provider";
import { useMarkLaunchReady } from "@/providers/launch-provider";

const DEFAULT_SESSIONS = 3;

type ProfileSnapshot = {
  onboardingStatus: "pending" | "skipped" | "completed";
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string | null;
  availableWeekdays: number[];
  sessionsPerWeek: number | null;
  availableEquipment: AvailableEquipment[];
  limitations: string | null;
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
};

export default function OnboardingScreen() {
  const profile = useQuery(api.athleteProfiles.mine);
  const user = useQuery(api.users.currentUser);
  useHydrateAthleteProfileCache(profile);

  const onboardingReady =
    profile !== undefined &&
    profile !== null &&
    user !== undefined &&
    user !== null;
  useMarkLaunchReady(onboardingReady);

  if (!onboardingReady || profile == null || user == null) {
    return null;
  }

  return <OnboardingWizard initial={profile} units={user.units} />;
}

function OnboardingWizard({
  initial,
  units,
}: {
  initial: ProfileSnapshot;
  units: "metric" | "imperial";
}) {
  const styles = useThemedStyles(createStyles);
  const translate = useT();
  const saveStep = useMutation(api.athleteProfiles.saveStep);
  const skipOnboarding = useMutation(api.athleteProfiles.skipOnboarding);
  const completeOnboarding = useMutation(api.athleteProfiles.completeOnboarding);

  const [stepIndex, setStepIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [primaryError, setPrimaryError] = useState<string | null>(null);

  const [level, setLevel] = useState<TrainingLevel | null>(initial.level);
  const [primaryGoal, setPrimaryGoal] = useState<TrainingGoal | null>(
    initial.primaryGoal,
  );
  const [secondaryGoals, setSecondaryGoals] = useState<TrainingGoal[]>(
    initial.secondaryGoals,
  );
  const [customGoal, setCustomGoal] = useState(initial.customGoal ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(initial.availableWeekdays);
  const [sessionsPerWeek, setSessionsPerWeek] = useState(
    initial.sessionsPerWeek ?? DEFAULT_SESSIONS,
  );
  const [availableEquipment, setAvailableEquipment] = useState<
    AvailableEquipment[]
  >(normalizeAvailableEquipment(initial.availableEquipment));
  const [limitations, setLimitations] = useState(initial.limitations ?? "");
  const [birthYear, setBirthYear] = useState<number | null>(initial.birthYear);
  const [weightKg, setWeightKg] = useState<number | null>(initial.weightKg);
  const [heightCm, setHeightCm] = useState<number | null>(initial.heightCm);
  const [measureTouched, setMeasureTouched] = useState(
    initial.birthYear != null ||
      initial.weightKg != null ||
      initial.heightCm != null,
  );

  const step = ONBOARDING_STEPS[stepIndex] ?? "welcome";
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;
  const progress = useMemo(
    () =>
      ONBOARDING_STEPS.map((_, index) =>
        index < stepIndex ? 1 : index === stepIndex ? 0.35 : 0,
      ),
    [stepIndex],
  );

  function seedMeasurements(patch: {
    birthYear?: number | null;
    weightKg?: number | null;
    heightCm?: number | null;
  }) {
    setMeasureTouched(true);
    setBirthYear((current) =>
      patch.birthYear !== undefined ? patch.birthYear : (current ?? 1995),
    );
    setWeightKg((current) =>
      patch.weightKg !== undefined ? patch.weightKg : (current ?? 75),
    );
    setHeightCm((current) =>
      patch.heightCm !== undefined ? patch.heightCm : (current ?? 175),
    );
  }

  async function writeLocalProfileCache() {
    await cacheAthleteProfile({
      level,
      primaryGoal,
      secondaryGoals,
      customGoal: customGoal.trim() || null,
      availableWeekdays: weekdays,
      sessionsPerWeek,
      availableEquipment,
      limitations: limitations.trim() || null,
      birthYear,
      weightKg,
      heightCm,
    });
  }

  async function goHomeAfter(action: () => Promise<null>) {
    setBusy(true);
    try {
      await action();
      await writeLocalProfileCache();
      router.replace(HOME_HREF);
    } finally {
      setBusy(false);
    }
  }

  async function persistCurrentStep() {
    switch (step) {
      case "welcome":
        return;
      case "experience":
        if (level) await saveStep({ level });
        break;
      case "goals":
        if (!primaryGoal) {
          setPrimaryError(t("onboarding.primaryRequired"));
          throw new Error("PRIMARY_GOAL_REQUIRED");
        }
        setPrimaryError(null);
        await saveStep({
          primaryGoal,
          secondaryGoals,
          customGoal: customGoal.trim() || undefined,
        });
        break;
      case "availability":
        await saveStep({
          availableWeekdays: weekdays,
          sessionsPerWeek,
        });
        break;
      case "equipment":
        await saveStep({ availableEquipment });
        break;
      case "limitations":
        if (limitations.trim()) {
          await saveStep({ limitations: limitations.trim() });
        }
        break;
      case "measurements":
        if (!measureTouched) return;
        await saveStep({
          ...(birthYear != null ? { birthYear } : {}),
          ...(weightKg != null ? { weightKg } : {}),
          ...(heightCm != null ? { heightCm } : {}),
        });
        break;
    }
    await writeLocalProfileCache();
  }

  async function onContinue() {
    if (busy) return;
    setBusy(true);
    try {
      await persistCurrentStep();
      if (isLast) {
        await completeOnboarding();
        await writeLocalProfileCache();
        router.replace(HOME_HREF);
        return;
      }
      setStepIndex((i) => i + 1);
    } catch (error) {
      if (error instanceof Error && error.message === "PRIMARY_GOAL_REQUIRED") {
        return;
      }
      throw error;
    } finally {
      setBusy(false);
    }
  }

  function onSkipStep() {
    if (busy || step === "welcome") return;
    setPrimaryError(null);
    if (isLast) {
      void goHomeAfter(() => completeOnboarding());
      return;
    }
    setStepIndex((i) => i + 1);
  }

  function onSkipForNow() {
    void goHomeAfter(() => skipOnboarding());
  }

  return (
    <Screen
      safe
      footer={
        <Stack gap="sm">
          <Button
            size="lg"
            label={
              isLast
                ? translate("onboarding.finish")
                : step === "welcome"
                  ? translate("onboarding.getStarted")
                  : translate("onboarding.continue")
            }
            loading={busy}
            onPress={() => {
              void onContinue();
            }}
          />
          {step !== "welcome" ? (
            <Button
              label={
                isLast
                  ? translate("onboarding.skipAndFinish")
                  : translate("onboarding.skip")
              }
              variant="tertiary"
              disabled={busy}
              onPress={onSkipStep}
            />
          ) : null}
          {initial.onboardingStatus === "pending" ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={onSkipForNow}
              hitSlop={8}
              style={styles.skipForNow}
            >
              <Text variant="bodySecondary" style={styles.skipForNowLabel}>
                {translate("onboarding.skipForNow")}
              </Text>
            </Pressable>
          ) : null}
        </Stack>
      }
    >
      <Stack gap="lg">
        <View style={styles.progressWrap}>
          <SegmentedProgress segments={progress} />
          <Text variant="caption" style={styles.stepLabel}>
            {translate("onboarding.stepOf", {
              current: stepIndex + 1,
              total: ONBOARDING_STEPS.length,
            })}
          </Text>
        </View>

        {step === "welcome" ? <WelcomeStep /> : null}
        {step === "experience" ? (
          <ExperienceStep value={level} onChange={setLevel} />
        ) : null}
        {step === "goals" ? (
          <GoalsStep
            primary={primaryGoal}
            secondary={secondaryGoals}
            customGoal={customGoal}
            onPrimaryChange={setPrimaryGoal}
            onSecondaryChange={setSecondaryGoals}
            onCustomGoalChange={setCustomGoal}
            primaryError={primaryError}
          />
        ) : null}
        {step === "availability" ? (
          <AvailabilityStep
            weekdays={weekdays}
            sessionsPerWeek={sessionsPerWeek}
            onWeekdaysChange={setWeekdays}
            onSessionsChange={setSessionsPerWeek}
          />
        ) : null}
        {step === "equipment" ? (
          <EquipmentStep
            value={availableEquipment}
            onChange={setAvailableEquipment}
          />
        ) : null}
        {step === "limitations" ? (
          <LimitationsStep value={limitations} onChange={setLimitations} />
        ) : null}
        {step === "measurements" ? (
          <MeasurementsStep
            birthYear={birthYear}
            weightKg={weightKg}
            heightCm={heightCm}
            units={units}
            onBirthYearChange={(year) => {
              seedMeasurements({ birthYear: year });
            }}
            onWeightKgChange={(kg) => {
              seedMeasurements({ weightKg: kg });
            }}
            onHeightCmChange={(cm) => {
              seedMeasurements({ heightCm: cm });
            }}
          />
        ) : null}
      </Stack>
    </Screen>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  progressWrap: {
    gap: spacing.sm,
  },
  stepLabel: {
    textAlign: "right" as const,
  },
  skipForNow: {
    alignItems: "center" as const,
    paddingVertical: spacing.xs,
  },
  skipForNowLabel: {
    textAlign: "center" as const,
    fontFamily: typography.family.medium,
    color: colors.textMuted,
  },
};
}