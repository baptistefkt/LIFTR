import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { useColors, type ColorTokens } from "@/providers/theme-provider";

export type IconName = {
  ios: SFSymbol;
  android: AndroidSymbol;
};

export type IconTone =
  | "default"
  | "strong"
  | "muted"
  | "accent"
  | "onAccent"
  | "danger"
  | "warning";

function toneColor(colors: ColorTokens, tone: IconTone): string {
  switch (tone) {
    case "default":
      return colors.textSecondary;
    case "strong":
      return colors.text;
    case "muted":
      return colors.textMuted;
    case "accent":
      return colors.accent;
    case "onAccent":
      return colors.accentText;
    case "danger":
      return colors.danger;
    case "warning":
      return colors.warning;
  }
}

type Props = {
  name: IconName;
  size?: number;
  tone?: IconTone;
  /** Explicit color; prefer `tone`. */
  color?: string;
};

export function Icon({ name, size = 20, tone = "default", color }: Props) {
  const colors = useColors();
  return (
    <SymbolView
      name={{ ios: name.ios, android: name.android, web: name.android }}
      tintColor={color ?? toneColor(colors, tone)}
      size={size}
      weight="medium"
    />
  );
}

/** Shared icon name pairs used across the app. Prefer outline glyphs. */
export const icons = {
  chevronRight: { ios: "chevron.right", android: "chevron_right" },
  reorder: { ios: "arrow.up.arrow.down", android: "swap_vert" },
  dragHandle: { ios: "line.3.horizontal", android: "drag_handle" },
  chevronUp: { ios: "chevron.up", android: "keyboard_arrow_up" },
  chevronDown: { ios: "chevron.down", android: "keyboard_arrow_down" },
  arrowRight: { ios: "arrow.right", android: "arrow_forward" },
  plus: { ios: "plus", android: "add" },
  minus: { ios: "minus", android: "remove" },
  search: { ios: "magnifyingglass", android: "search" },
  play: { ios: "play.fill", android: "play_arrow" },
  pause: { ios: "pause.fill", android: "pause" },
  list: { ios: "list.bullet", android: "list" },
  close: { ios: "xmark", android: "close" },
  more: { ios: "ellipsis", android: "more_horiz" },
  calendar: { ios: "calendar", android: "calendar_today" },
  person: { ios: "person", android: "person" },
  dumbbell: { ios: "dumbbell", android: "fitness_center" },
  equipment: { ios: "wrench.and.screwdriver", android: "build" },
  chart: { ios: "chart.bar", android: "bar_chart" },
  trophy: { ios: "trophy", android: "emoji_events" },
  flame: { ios: "flame", android: "local_fire_department" },
  checkmark: { ios: "checkmark", android: "check" },
  checkCircle: { ios: "checkmark.circle", android: "check_circle" },
  cloud: { ios: "icloud.and.arrow.up", android: "cloud_upload" },
  cloudDone: { ios: "checkmark.icloud", android: "cloud_done" },
  sparkles: { ios: "sparkles", android: "auto_awesome" },
  clock: { ios: "clock", android: "schedule" },
  timer: { ios: "timer", android: "timer" },
  program: { ios: "rectangle.stack", android: "layers" },
  warning: { ios: "exclamationmark.triangle", android: "warning" },
  pending: { ios: "circle.dotted", android: "pending" },
  eye: { ios: "eye", android: "visibility" },
  eyeOff: { ios: "eye.slash", android: "visibility_off" },
  trash: { ios: "trash", android: "delete" },
  pencil: { ios: "pencil", android: "edit" },
  skip: { ios: "forward.end", android: "skip_next" },
  undo: { ios: "arrow.uturn.backward", android: "undo" },
  signOut: { ios: "rectangle.portrait.and.arrow.right", android: "logout" },
  globe: { ios: "globe", android: "language" },
  scale: { ios: "scalemass", android: "scale" },
  speaker: { ios: "speaker.wave.2", android: "volume_up" },
  haptics: { ios: "hand.tap", android: "vibration" },
  bell: { ios: "bell", android: "notifications" },
  moon: { ios: "moon.zzz", android: "bedtime" },
  circle: { ios: "circle", android: "radio_button_unchecked" },
} as const satisfies Record<string, IconName>;