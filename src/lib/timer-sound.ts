/**
 * Countdown feedback: haptics (always) + optional oscillator beep (native builds).
 *
 * Audio: react-native-audio-api. Native TurboModule id is `AudioAPIModule`
 * (Android NAME / iOS RCT_EXPORT_MODULE / JS TurboModuleRegistry).
 * Expo Go has no native module → beeps no-op safely.
 */
import { Platform, TurboModuleRegistry, Vibration } from "react-native";
import * as Haptics from "@/lib/haptics";
import { getTimerSoundEnabled } from "@/lib/preferences";

type GainNodeLike = {
  gain: { value: number };
  connect: (dest: unknown) => void;
};

type OscillatorLike = {
  type: string;
  frequency: { value: number };
  connect: (dest: GainNodeLike) => void;
  start: (when?: number) => void;
  stop: (when?: number) => void;
};

type AudioContextLike = {
  state: string;
  currentTime: number;
  destination: unknown;
  resume: () => Promise<void>;
  suspend?: () => Promise<void>;
  createOscillator: () => OscillatorLike;
  createGain: () => GainNodeLike;
};

type AudioContextCtor = new (options?: {
  latencyHint?: string;
}) => AudioContextLike;

type AudioManagerLike = {
  setSystemOptions: (options: {
    ios?: { category?: string; mode?: string; options?: string[] };
  }) => void;
  setAudioSessionActivity: (enabled: boolean) => Promise<void>;
};

const MARKS = [3, 2, 1, 0] as const;
/** Must match NativeAudioAPIModuleSpec.NAME / RCT_EXPORT_MODULE(AudioAPIModule). */
const NATIVE_MODULE_NAME = "AudioAPIModule";

let AudioContextClass: AudioContextCtor | null | undefined;
let AudioManager: AudioManagerLike | null | undefined;
let ctx: AudioContextLike | null = null;
let sessionReady = false;
let soundEnabled = true;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;
function setError(_error: unknown) {
  // Diagnostic hook for audio failures; intentionally unused for now.
}

function hasNativeAudioModule() {
  try {
    return TurboModuleRegistry.get(NATIVE_MODULE_NAME) != null;
  } catch {
    return false;
  }
}

function loadAudioApi(): {
  AudioContext: AudioContextCtor | null;
  AudioManager: AudioManagerLike | null;
} {
  if (AudioContextClass !== undefined) {
    return {
      AudioContext: AudioContextClass,
      AudioManager: AudioManager ?? null,
    };
  }
  if (!hasNativeAudioModule()) {
    AudioContextClass = null;
    AudioManager = null;
    setError(
      `Native module ${NATIVE_MODULE_NAME} missing (Expo Go or APK built without react-native-audio-api)`,
    );
    return { AudioContext: null, AudioManager: null };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-audio-api") as {
      AudioContext?: AudioContextCtor;
      AudioManager?: AudioManagerLike;
    };
    AudioContextClass = mod.AudioContext ?? null;
    AudioManager = mod.AudioManager ?? null;
    if (!AudioContextClass) {
      setError("react-native-audio-api loaded but AudioContext export missing");
    }
  } catch (error) {
    setError(error);
    AudioContextClass = null;
    AudioManager = null;
  }
  return {
    AudioContext: AudioContextClass,
    AudioManager: AudioManager ?? null,
  };
}

function getContext(): AudioContextLike | null {
  if (ctx) return ctx;
  const { AudioContext: Ctor } = loadAudioApi();
  if (!Ctor) return null;
  try {
    ctx = new Ctor({ latencyHint: "interactive" });
    return ctx;
  } catch (error) {
    setError(error);
    return null;
  }
}

async function ensureAudioReady(): Promise<AudioContextLike | null> {
  const { AudioManager: manager } = loadAudioApi();
  const audio = getContext();
  if (!audio) return null;

  if (!sessionReady && manager) {
    try {
      // iOS needs an explicit playback session; Android ignores this unless
      // android.mode is inCommunication (we don't need that for short beeps).
      manager.setSystemOptions({
        ios: {
          category: "playback",
          mode: "default",
          options: ["mixWithOthers"],
        },
      });
      await manager.setAudioSessionActivity(true);
      sessionReady = true;
    } catch (error) {
      setError(error);
      // Still try resume + play; session activation is mainly an iOS concern.
    }
  }

  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch (error) {
      setError(error);
      return null;
    }
  }
  return audio;
}

function playTone(
  audio: AudioContextLike,
  freq: number,
  durSec: number,
  gainValue: number,
) {
  // Match Software Mansion oscillator examples: new osc per beep, simple gain.
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t0 = audio.currentTime;
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + durSec);
}

export async function initTimerSounds(): Promise<void> {
  soundEnabled = await getTimerSoundEnabled();
  if (!soundEnabled) {
    await releaseTimerAudio();
    return;
  }
  // Warm the context without holding the OS audio session open.
  getContext();
}

export function setTimerSoundEnabledCache(value: boolean) {
  soundEnabled = value;
  if (!value) void releaseTimerAudio();
}

/** Drop the OS audio session and suspend the context until the next beep. */
export async function releaseTimerAudio(): Promise<void> {
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  const { AudioManager: manager } = loadAudioApi();
  if (sessionReady && manager) {
    try {
      await manager.setAudioSessionActivity(false);
    } catch (error) {
      setError(error);
    }
  }
  sessionReady = false;
  if (ctx?.suspend && ctx.state === "running") {
    try {
      await ctx.suspend();
    } catch (error) {
      setError(error);
    }
  }
}

function scheduleAudioRelease(delayMs: number) {
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => {
    releaseTimer = null;
    void releaseTimerAudio();
  }, delayMs);
}

function hapticForMark(mark: number) {
  if (!Haptics.areHapticsEnabled()) return;
  // Pixel / Android 15: short one-shots and 2-step impact waveforms are often
  // dropped. Notification / 4-step patterns still play.
  if (mark === 0) {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return;
  }
  if (Platform.OS === "android") {
    Vibration.vibrate([0, 30, 50, 1]);
    return;
  }
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

async function beepForMark(mark: number) {
  if (!soundEnabled) return;
  const audio = await ensureAudioReady();
  if (!audio) return;
  try {
    playTone(audio, mark === 0 ? 1760 : 880, 0.09, 0.45);
    scheduleAudioRelease(400);
  } catch (error) {
    setError(error);
  }
}

/** Fire haptic (+ sound if enabled) for one countdown mark. */
export function playCountdownMark(mark: number) {
  if (mark < 0 || mark > 3) return;
  hapticForMark(mark);
  void beepForMark(mark);
}

/**
 * Schedule marks at endsAt−3s/−2s/−1s/0. Haptics don't need digit-sync tricks.
 * Returns cancel function (pause / new deadline / leave rest).
 */
export function scheduleCountdownFeedback(endsAt: number): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const now = Date.now();

  // Activate shortly before the first beep so play() stays prompt, then
  // release after the last mark instead of holding the session open.
  const warmDelay = endsAt - 3200 - now;
  if (soundEnabled && warmDelay > -80) {
    timers.push(
      setTimeout(() => {
        void ensureAudioReady();
      }, Math.max(0, warmDelay)),
    );
  }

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
    void releaseTimerAudio();
  };
}
