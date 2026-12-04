import { router, type Href } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { ListGroup, ListRow } from "@/components/list-row";
import { SkeletonRows } from "@/components/skeleton";
import { icons } from "@/components/icon";
import {
  goalLabel,
  hasTrainingProfileData,
  levelLabel,
  type TrainingProfileSection,
} from "@/domain/athlete-profile";
import { equipmentDisplayName } from "@/i18n/display";
import { ONBOARDING_HREF } from "@/lib/onboarding-gate";
import { formatWeekdaysShort } from "@/lib/weekdays";
import { useT } from "@/providers/i18n-provider";

export default function TrainingProfileIndexScreen() {
  const t = useT();
  const profile = useQuery(api.athleteProfiles.mine);
  const user = useQuery(api.users.currentUser);

  if (profile === undefined || profile === null || user === undefined) {
    return (
      <Screen>
        <SkeletonRows count={5} />
      </Screen>
    );
  }

  const hasData = hasTrainingProfileData(profile);

  if (!hasData) {
    return (
      <Screen>
        <ListGroup>
          <ListRow
            title={t("trainingProfile.setup")}
            subtitle={t("trainingProfile.setupSubtitle")}
            icon={icons.person}
            onPress={() => router.push(ONBOARDING_HREF)}
            last
          />
        </ListGroup>
      </Screen>
    );
  }

  const availabilityLabel = formatWeekdaysShort(profile.availableWeekdays);
  const goalSummary = profile.primaryGoal
    ? [
        goalLabel(profile.primaryGoal),
        ...profile.secondaryGoals.map(goalLabel),
      ].join(" · ")
    : profile.customGoal
      ? profile.customGoal
      : null;
  const sessionsLabel =
    profile.sessionsPerWeek != null
      ? t("trainingProfile.sessionsPerWeek", {
          count: profile.sessionsPerWeek,
        })
      : null;
  const availabilitySummary = availabilityLabel
    ? sessionsLabel
      ? `${availabilityLabel} · ${sessionsLabel}`
      : availabilityLabel
    : sessionsLabel;
  const equipmentSummary =
    profile.availableEquipment.length > 0
      ? profile.availableEquipment.map(equipmentDisplayName).join(" · ")
      : null;
  const measurementsSummary = (() => {
    const parts: string[] = [];
    if (profile.birthYear != null) {
      parts.push(t("trainingProfile.born", { year: profile.birthYear }));
    }
    if (profile.weightKg != null) {
      parts.push(
        user?.units === "imperial"
          ? `${Math.round(profile.weightKg * 2.2046226218)} lb`
          : `${profile.weightKg} kg`,
      );
    }
    if (profile.heightCm != null) {
      parts.push(
        user?.units === "imperial"
          ? `${Math.round(profile.heightCm / 2.54)} in`
          : `${Math.round(profile.heightCm)} cm`,
      );
    }
    return parts.length > 0 ? parts.join(" · ") : null;
  })();

  const openSection = (section: TrainingProfileSection) => {
    router.push(`/(app)/training-profile/${section}` as Href);
  };

  return (
    <Screen>
      <ListGroup>
        <ListRow
          title={t("trainingProfile.experience")}
          right={profile.level ? levelLabel(profile.level) : "—"}
          icon={icons.dumbbell}
          onPress={() => openSection("experience")}
        />
        <ListRow
          title={t("trainingProfile.goals")}
          subtitle={goalSummary ?? undefined}
          right={goalSummary ? undefined : "—"}
          icon={icons.flame}
          onPress={() => openSection("goals")}
        />
        <ListRow
          title={t("trainingProfile.availability")}
          subtitle={availabilitySummary ?? undefined}
          right={availabilitySummary ? undefined : "—"}
          icon={icons.calendar}
          onPress={() => openSection("availability")}
        />
        <ListRow
          title={t("trainingProfile.equipment")}
          subtitle={equipmentSummary ?? undefined}
          right={equipmentSummary ? undefined : "—"}
          icon={icons.equipment}
          onPress={() => openSection("equipment")}
        />
        <ListRow
          title={t("trainingProfile.limitations")}
          subtitle={profile.limitations ?? undefined}
          right={profile.limitations ? undefined : "—"}
          icon={icons.warning}
          onPress={() => openSection("limitations")}
        />
        <ListRow
          title={t("trainingProfile.measurements")}
          subtitle={measurementsSummary ?? undefined}
          right={measurementsSummary ? undefined : "—"}
          icon={icons.scale}
          onPress={() => openSection("measurements")}
          last
        />
      </ListGroup>
    </Screen>
  );
}
