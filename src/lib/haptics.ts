import { Platform, Vibration } from "react-native";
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Rare celebration punch: medium — pause — medium — pause — long sustain.
 * Android uses a vibration pattern (impact APIs feel soft there);
 * iOS pairs Medium taps with a sustained system buzz on the finale.
 */
export async function celebrateAsync(): Promise<void> {
  if (!hapticsEnabled) return;

  if (Platform.OS === "android") {
    // delay, med, long gap, med, long gap, super long
    Vibration.vibrate([0, 55, 220, 55, 280, 520]);
    return;
  }

  const medium = ExpoHaptics.ImpactFeedbackStyle.Medium;
  const heavy = ExpoHaptics.ImpactFeedbackStyle.Heavy;
  await ExpoHaptics.impactAsync(medium);
  await sleep(220);
  await ExpoHaptics.impactAsync(medium);
  await sleep(280);
  // iOS Vibration.vibrate(ms) is ignored for duration — stack Heavy hits
  // under a repeated system buzz to fake a long sustain.
  Vibration.vibrate();
  await ExpoHaptics.impactAsync(heavy);
  await sleep(70);
  Vibration.vibrate();
  await ExpoHaptics.impactAsync(heavy);
  await sleep(70);
  Vibration.vibrate();
  await ExpoHaptics.impactAsync(heavy);
  await sleep(90);
  Vibration.vibrate();
  await ExpoHaptics.impactAsync(heavy);
}

/** Short, crisp "you did it" accent for a mid-session personal record. */
export async function recordAsync(): Promise<void> {
  if (!hapticsEnabled) return;
  if (Platform.OS === "android") {
    Vibration.vibrate([0, 40, 90, 40, 90, 120]);
    return;
  }
  await ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Medium);
  await sleep(110);
  await ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Success);
}

/** Stop an in-flight Android celebrate pattern (no-op on iOS). */
export function cancelCelebrate(): void {
  Vibration.cancel();
}
