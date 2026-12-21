import { Host, Switch } from "@expo/ui";
import {
  accessibilityLabel as accessibilityLabelMod,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import {
  toneColor,
  type ThemedSwitchProps,
} from "@/components/themed-switch-shared";
import { useColors } from "@/providers/theme-provider";

/** Native Expo UI switch. Always use this — never raw RN `Switch`. */
export function ThemedSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  tone = "accent",
}: ThemedSwitchProps) {
  const colors = useColors();

  return (
    <Host matchContents>
      <Switch
        value={value}
        onValueChange={onValueChange}
        modifiers={[
          tint(toneColor(colors, tone)),
          ...(accessibilityLabel
            ? [accessibilityLabelMod(accessibilityLabel)]
            : []),
        ]}
      />
    </Host>
  );
}
