import type { ColorTokens } from "@/providers/theme-provider";

export type SwitchTone = "accent" | "warning" | "danger";

export type ThemedSwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  /**
   * ON-state color. Default `accent` for settings/preferences.
   * Use `warning` / `danger` only when the toggle itself is semantic
   * (e.g. flagging pain) — never for decoration.
   */
  tone?: SwitchTone;
};

export function toneColor(colors: ColorTokens, tone: SwitchTone): string {
  switch (tone) {
    case "accent":
      return colors.accent;
    case "warning":
      return colors.warning;
    case "danger":
      return colors.danger;
  }
}
