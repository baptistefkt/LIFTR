/**
 * Countdown feedback: haptics (always) + optional oscillator beep (native builds).
 *
 * On Pixel / many Androids, impact + selection haptics are weak or off while
 * notification vibration still works — use notification feedback for every mark.
 */
import { Platform, TurboModuleRegistry, Vibration } from "react-native";
import * as Haptics from "expo-haptics";
import { getTimerSoundEnabled } from "@/lib/preferences";

type GainNodeLike = {
  gain: {
    setValueAtTime: (value: number, time: number) => void;
    exponentialRampToValueAtTime: (value: number, time: number) => void;
  };
  connect: (dest: unknown) => void;
};

type OscillatorLike = {
  type: string;
  frequency: { value: number };
  connect: (dest: GainNodeLike) => void;
  start: (when: number) => void;
  stop: (when: number) => void;
};

type AudioContextLike = {
  state: string;
  currentTime: number;
  destination: unknown;
  resume: () => Promise<void>;
  createOscillator: () => OscillatorLike;
  createGain: () => GainNodeLike;
};

type AudioContextCtor = new (options?: {
  latencyHint?: string;
}) => AudioContextLike;

const MARKS = [3, 2, 1, 0] as const;

let AudioContextClass: AudioContextCtor | null | undefined;
let ctx: AudioContextLike | null = null;
let soundEnabled = true;

function hasNativeAudioModule() {
  try {
    return TurboModuleRegistry.get("NativeAudioAPIModule") != null;
  } catch {
    return false;
  }
}

function loadAudioContextClass(): AudioContextCtor | null {
  if (AudioContextClass !== undefined) return AudioContextClass;
  if (!hasNativeAudioModule()) {
    AudioContextClass = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-audio-api") as {
      AudioContext?: AudioContextCtor;
    };
    AudioContextClass = mod.AudioContext ?? null;
  } catch {
    AudioContextClass = null;
  }
  return AudioContextClass;
}

function getContext(): AudioContextLike | null {
  if (ctx) return ctx;
  const Ctor = loadAudioContextClass();
  if (!Ctor) return null;
  try {
    ctx = new Ctor({ latencyHint: "interactive" });
    return ctx;
  } catch {
    return null;
  }
}

export async function initTimerSounds(): Promise<void> {
  soundEnabled = await getTimerSoundEnabled();
  const audio = getContext();
  if (audio && audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      // ignore
    }
  }
}

export function setTimerSoundEnabledCache(value: boolean) {
  soundEnabled = value;
}

function hapticForMark(mark: number) {
  // Pixel / Android 15: short one-shots (Vibration.vibrate(40)) and 2-step
  // impact waveforms are often dropped entirely. Notification patterns use
  // 4-step waveforms and still play — so ticks must also be 4-step, just short.
  // Refs: Android 15 Pixel short vibrate regressions; expo-haptics Impact = 2-step.
  if (mark === 0) {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return;
  }
  if (Platform.OS === "android") {
    // [off, on, off, on] — one brief pulse + tiny trailing step (keeps length 4).
    Vibration.vibrate([0, 30, 50, 1]);
    return;
  }
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

function beepForMark(mark: number) {
  if (!soundEnabled) return;
  const audio = getContext();
  if (!audio) return;
  if (audio.state === "suspended") void audio.resume();

  const freq = mark === 0 ? 1760 : 880;
  const dur = 0.08;
  const t0 = audio.currentTime;
  try {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.4, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  } catch {
    // ignore
  }
}

/** Fire haptic (+ sound if enabled) for one countdown mark. */
export function playCountdownMark(mark: number) {
  if (mark < 0 || mark > 3) return;
  hapticForMark(mark);
  beepForMark(mark);
}

/**
 * Schedule marks at endsAt−3s/−2s/−1s/0. Haptics don't need digit-sync tricks.
 * Returns cancel function (pause / new deadline / leave rest).
 */
export function scheduleCountdownFeedback(endsAt: number): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const now = Date.now();

  for (const mark of MARKS) {
    const delay = endsAt - mark * 1000 - now;
    if (delay < -80) continue;
    timers.push(
      setTimeout(() => {
        playCountdownMark(mark);
      }, Math.max(0, delay)),
    );
  }

  return () => {
    for (const id of timers) clearTimeout(id);
  };
}
