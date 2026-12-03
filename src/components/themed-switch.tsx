import { Platform } from "react-native";
import { Host, Switch as UniversalSwitch } from "@expo/ui";
import { Switch as ComposeSwitch } from "@expo/ui/jetpack-compose";
import {
  accessibilityLabel as accessibilityLabelMod,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { colors } from "@/theme";

type Props = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
};

/** Native Expo UI switch, tinted with the brand accent (active state). */
export function ThemedSwitch({
  value,
  onValueChange,
  accessibilityLabel,
}: Props) {
  if (Platform.OS === "android") {
    return (
      <Host matchContents>
        <ComposeSwitch
          value={value}
          onCheckedChange={onValueChange}
          colors={{
            checkedTrackColor: colors.accent,
            checkedThumbColor: colors.accentText,
            checkedBorderColor: colors.accent,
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
          tint(colors.accent),
          ...(accessibilityLabel
            ? [accessibilityLabelMod(accessibilityLabel)]
            : []),
        ]}
      />
    </Host>
  );
}
