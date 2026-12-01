import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { colors } from "@/theme";

export type IconName = {
  ios: SFSymbol;
  android: AndroidSymbol;
};

type Props = {
  name: IconName;
  size?: number;
  color?: string;
};

export function Icon({
  name,
  size = 20,
  color = colors.textSecondary,
}: Props) {
  return (
    <SymbolView
      name={{ ios: name.ios, android: name.android, web: name.android }}
      tintColor={color}
      size={size}
    />
  );
}

/** Shared icon name pairs used across the app. */
export const icons = {
  chevronRight: { ios: "chevron.right", android: "chevron_right" },
  plus: { ios: "plus", android: "add" },
  minus: { ios: "minus", android: "remove" },
  search: { ios: "magnifyingglass", android: "search" },
  play: { ios: "play.fill", android: "play_arrow" },
  list: { ios: "list.bullet", android: "list" },
  close: { ios: "xmark", android: "close" },
  calendar: { ios: "calendar", android: "calendar_today" },
  person: { ios: "person.fill", android: "person" },
  dumbbell: { ios: "dumbbell.fill", android: "fitness_center" },
  chart: { ios: "chart.bar.fill", android: "bar_chart" },
  trophy: { ios: "trophy.fill", android: "emoji_events" },
  flame: { ios: "flame.fill", android: "local_fire_department" },
  checkmark: { ios: "checkmark.circle.fill", android: "check_circle" },
  cloud: { ios: "icloud.and.arrow.up", android: "cloud_upload" },
  sparkles: { ios: "sparkles", android: "auto_awesome" },
  clock: { ios: "clock.fill", android: "schedule" },
  workout: { ios: "figure.strengthtraining.traditional", android: "fitness_center" },
  program: { ios: "rectangle.stack.fill", android: "layers" },
  completed: { ios: "checkmark.circle.fill", android: "check_circle" },
  interrupted: { ios: "exclamationmark.triangle.fill", android: "warning" },
  inProgress: { ios: "circle.dotted", android: "pending" },
} as const satisfies Record<string, IconName>;
