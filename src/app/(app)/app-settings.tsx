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
import { useT } from "@/providers/i18n-provider";
import type { AppLocale } from "@/i18n";

const LOCALE_OPTIONS = [
  { value: "en" as const, labelKey: "settings.localeEn" },
  { value: "fr" as const, labelKey: "settings.localeFr" },
];

export default function AppSettingsScreen() {
  const t = useT();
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

  const locale = (user?.locale ?? "en") as AppLocale;
  const units = user?.units ?? "metric";

  const unitsOptions = [
    { value: "metric" as const, label: t("settings.unitsMetric") },
    { value: "imperial" as const, label: t("settings.unitsImperial") },
  ];

  const localeLabel = (value: AppLocale) =>
    t(value === "fr" ? "settings.localeFr" : "settings.localeEn");

  return (
    <Screen>
      <Stack style={styles.sections}>
        <ListGroup>
          <ListRow
            title={t("settings.sounds")}
            subtitle={t("settings.soundsSubtitle")}
            icon={icons.speaker}
            showChevron={false}
            right={
              <ThemedSwitch
                accessibilityLabel={t("settings.sounds")}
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
            title={t("settings.haptics")}
            subtitle={t("settings.hapticsSubtitle")}
            icon={icons.haptics}
            showChevron={false}
            right={
              <ThemedSwitch
                accessibilityLabel={t("settings.haptics")}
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
            title={t("settings.language")}
            icon={icons.globe}
            right={localeLabel(locale)}
            onPress={() => setLanguageOpen(true)}
            last
          />
        </ListGroup>

        <Stack gap="xs">
          <Text variant="eyebrow">{t("settings.units")}</Text>
          <SegmentedControl
            options={unitsOptions}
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
          <Text variant="title">{t("settings.language")}</Text>
          <ListGroup>
            {LOCALE_OPTIONS.map((option, index) => {
              const selected = option.value === locale;
              return (
                <ListRow
                  key={option.value}
                  title={t(option.labelKey)}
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
