import { Host, Switch } from "@expo/ui";
import type { ThemedSwitchProps } from "@/components/themed-switch-shared";

/**
 * Native Expo UI switch. Always use this — never raw RN `Switch`.
 *
 * This file is the web version; `.ios` and `.android` add the tone colors.
 * Keep `@expo/ui/swift-ui` and `@expo/ui/jetpack-compose` imports in those:
 * loading them on web crashes the app.
 */
export function ThemedSwitch({ value, onValueChange }: ThemedSwitchProps) {
  return (
    <Host matchContents>
      <Switch value={value} onValueChange={onValueChange} />
    </Host>
  );
}
