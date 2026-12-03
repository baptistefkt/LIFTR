import * as ExpoHaptics from "expo-haptics";
import { getHapticsEnabled } from "@/lib/preferences";

export const ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle;
export const NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType;

let hapticsEnabled = true;

/** Load preference into the sync cache (call at app launch). */
export async function initHaptics(): Promise<void> {
  hapticsEnabled = await getHapticsEnabled();
}

export function setHapticsEnabledCache(value: boolean) {
  hapticsEnabled = value;
}

export function areHapticsEnabled(): boolean {
  return hapticsEnabled;
}

export async function selectionAsync(): Promise<void> {
  if (!hapticsEnabled) return;
  await ExpoHaptics.selectionAsync();
}

export async function impactAsync(
  style: ExpoHaptics.ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle.Light,
): Promise<void> {
  if (!hapticsEnabled) return;
  await ExpoHaptics.impactAsync(style);
}

export async function notificationAsync(
  type: ExpoHaptics.NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType
    .Success,
): Promise<void> {
  if (!hapticsEnabled) return;
  await ExpoHaptics.notificationAsync(type);
}
