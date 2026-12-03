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
import { ONBOARDING_HREF } from "@/lib/onboarding-gate";
import { formatWeekdaysShort } from "@/lib/weekdays";

export default function TrainingProfileIndexScreen() {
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
            title="Set up training profile"
            subtitle="Optional guided setup — skip any step"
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
  const availabilitySummary = availabilityLabel
    ? profile.sessionsPerWeek
      ? `${availabilityLabel} · ${profile.sessionsPerWeek}/week`
      : availabilityLabel
    : profile.sessionsPerWeek
      ? `${profile.sessionsPerWeek} sessions/week`
      : null;
  const measurementsSummary = (() => {
    const parts: string[] = [];
    if (profile.birthYear != null) parts.push(`Born ${profile.birthYear}`);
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
          title="Experience"
          right={profile.level ? levelLabel(profile.level) : "—"}
          icon={icons.dumbbell}
          onPress={() => openSection("experience")}
        />
        <ListRow
          title="Goals"
          subtitle={goalSummary ?? undefined}
          right={goalSummary ? undefined : "—"}
          icon={icons.flame}
          onPress={() => openSection("goals")}
        />
        <ListRow
          title="Availability"
          subtitle={availabilitySummary ?? undefined}
          right={availabilitySummary ? undefined : "—"}
          icon={icons.calendar}
          onPress={() => openSection("availability")}
        />
        <ListRow
          title="Limitations"
          subtitle={profile.limitations ?? undefined}
          right={profile.limitations ? undefined : "—"}
          icon={icons.warning}
          onPress={() => openSection("limitations")}
        />
        <ListRow
          title="Measurements"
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
