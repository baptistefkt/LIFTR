import type { Href } from "expo-router";

export type OnboardingStatus = "pending" | "skipped" | "completed";

const ONBOARDING_HREF = "/(onboarding)" as Href;
const HOME_HREF = "/(app)/(tabs)/home" as Href;

/** Post-auth destination: pending profiles enter onboarding once. */
export function postAuthHref(
  status: OnboardingStatus | null | undefined,
): Href {
  if (status == null || status === "pending") {
    return ONBOARDING_HREF;
  }
  return HOME_HREF;
}

export function needsOnboarding(
  status: OnboardingStatus | null | undefined,
): boolean {
  return status == null || status === "pending";
}

export { ONBOARDING_HREF, HOME_HREF };
