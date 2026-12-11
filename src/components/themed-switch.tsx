import { Platform } from "react-native";
import { Host, Switch as UniversalSwitch } from "@expo/ui";
import { Switch as ComposeSwitch } from "@expo/ui/jetpack-compose";
import {
  accessibilityLabel as accessibilityLabelMod,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useColors, type ColorTokens } from "@/providers/theme-provider";

export type SwitchTone = "accent" | "warning" | "danger";

type Props = {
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

function toneColor(colors: ColorTokens, tone: SwitchTone): string {
  switch (tone) {
    case "accent":
      return colors.accent;
    case "warning":
      return colors.warning;
    case "danger":
      return colors.danger;
  }
}

/** Native Expo UI switch. Always use this — never raw RN `Switch`. */
export function ThemedSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  tone = "accent",
}: Props) {
  const colors = useColors();
  const onColor = toneColor(colors, tone);

  if (Platform.OS === "android") {
    return (
      <Host matchContents>
        <ComposeSwitch
          value={value}
          onCheckedChange={onValueChange}
          colors={{
            checkedTrackColor: onColor,
            checkedThumbColor: colors.accentText,
            checkedBorderColor: onColor,
            uncheckedTrackColor: colors.surfacePressed,
            uncheckedThumbColor: colors.white,
            uncheckedBorderColor: colors.hairlineStrong,
          }}
        />
      </Host>
    );
  }

  return (
    <Host matchContents>
      <UniversalSwitch
        value={value}
        onValueChange={onValueChange}
        modifiers={[
          tint(onColor),
          ...(accessibilityLabel
            ? [accessibilityLabelMod(accessibilityLabel)]
            : []),
        ]}
      />
    </Host>
  );
}