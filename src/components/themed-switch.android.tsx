import { Host } from "@expo/ui";
import { Switch } from "@expo/ui/jetpack-compose";
import {
  toneColor,
  type ThemedSwitchProps,
} from "@/components/themed-switch-shared";
import { useColors } from "@/providers/theme-provider";

/** Native Expo UI switch. Always use this — never raw RN `Switch`. */
export function ThemedSwitch({
  value,
  onValueChange,
  tone = "accent",
}: ThemedSwitchProps) {
  const colors = useColors();
  const onColor = toneColor(colors, tone);

  return (
    <Host matchContents>
      <Switch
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
