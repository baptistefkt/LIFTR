import { useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { SegmentedControl } from "@/components/segmented-control";
import { ThemedSwitch } from "@/components/themed-switch";
import { Sheet } from "@/components/sheet";
import { Icon, icons } from "@/components/icon";
import {
  getHapticsEnabled,
  getTimerSoundEnabled,
  setHapticsEnabled,
  setTimerSoundEnabled,
} from "@/lib/preferences";
import { setHapticsEnabledCache } from "@/lib/haptics";
import { setTimerSoundEnabledCache } from "@/lib/timer-sound";
import { sectionGap, spacing } from "@/theme";

const LOCALE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
] as const;

type Locale = (typeof LOCALE_OPTIONS)[number]["value"];

const UNITS_OPTIONS = [
  { value: "metric", label: "Kilograms" },
  { value: "imperial", label: "Pounds" },
] as const;

function localeLabel(locale: Locale): string {
  return (
    LOCALE_OPTIONS.find((option) => option.value === locale)?.label ?? locale
  );
}

export default function AppSettingsScreen() {
  const user = useQuery(api.users.currentUser);
  const updatePreferences = useMutation(api.users.updatePreferences);
  const [timerSound, setTimerSound] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [languageOpen, setLanguageOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([getTimerSoundEnabled(), getHapticsEnabled()]).then(
        ([soundEnabled, hapticsEnabled]) => {
          if (!alive) return;
          setTimerSound(soundEnabled);
          setHaptics(hapticsEnabled);
        },
      );
      return () => {
        alive = false;
      };
    }, []),
  );

  const locale = user?.locale ?? "en";
  const units = user?.units ?? "metric";

  return (
    <Screen>
      <Stack style={styles.sections}>
        <ListGroup>
          <ListRow
            title="Sounds"
            subtitle="App audio feedback, including timer beeps"
            icon={icons.speaker}
            showChevron={false}
            right={
              <ThemedSwitch
                accessibilityLabel="Sounds"
                value={timerSound}
                onValueChange={(value) => {
                  setTimerSound(value);
                  setTimerSoundEnabledCache(value);
                  void setTimerSoundEnabled(value);
                }}
              />
            }
          />
          <ListRow
            title="Haptic feedback"
            subtitle="Vibration on taps, timers, and actions"
            icon={icons.haptics}
            showChevron={false}
            right={
              <ThemedSwitch
                accessibilityLabel="Haptic feedback"
                value={haptics}
                onValueChange={(value) => {
                  setHaptics(value);
                  setHapticsEnabledCache(value);
                  void setHapticsEnabled(value);
                }}
              />
            }
          />
          <ListRow
            title="Language"
            icon={icons.globe}
            right={localeLabel(locale)}
            onPress={() => setLanguageOpen(true)}
            last
          />
        </ListGroup>

        <Stack gap="xs">
          <Text variant="eyebrow">Units</Text>
          <SegmentedControl
            options={UNITS_OPTIONS}
            value={units}
            onChange={(value) => {
              void updatePreferences({ units: value });
            }}
          />
        </Stack>
      </Stack>

      <Sheet
        visible={languageOpen}
        onDismiss={() => setLanguageOpen(false)}
        size="fit"
      >
        <Stack gap="md" style={styles.sheetBody}>
          <Text variant="title">Language</Text>
          <ListGroup>
            {LOCALE_OPTIONS.map((option, index) => {
              const selected = option.value === locale;
              return (
                <ListRow
                  key={option.value}
                  title={option.label}
                  showChevron={false}
                  right={
                    selected ? (
                      <Icon name={icons.checkmark} size={18} tone="accent" />
                    ) : null
                  }
                  onPress={() => {
                    void updatePreferences({ locale: option.value });
                    setLanguageOpen(false);
                  }}
                  last={index === LOCALE_OPTIONS.length - 1}
                />
              );
            })}
          </ListGroup>
        </Stack>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: sectionGap - spacing.sm,
  },
  sheetBody: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.md,
  },
});
