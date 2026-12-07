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
import { Stepper } from "@/components/stepper";
import { Icon, icons } from "@/components/icon";
import {
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  getHapticsEnabled,
  getReminderTime,
  getRemindersEnabled,
  getTimerSoundEnabled,
  setHapticsEnabled,
  setReminderTime,
  setRemindersEnabled,
  setTimerSoundEnabled,
} from "@/lib/preferences";
import { setHapticsEnabledCache } from "@/lib/haptics";
import { setTimerSoundEnabledCache } from "@/lib/timer-sound";
import {
  hasReminderPermissions,
  requestReminderPermissions,
  resyncSessionReminders,
} from "@/lib/session-reminders";
import { sectionGap, spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";
import type { AppLocale } from "@/i18n";

const LOCALE_OPTIONS = [
  { value: "en" as const, labelKey: "settings.localeEn" },
  { value: "fr" as const, labelKey: "settings.localeFr" },
];

function formatReminderTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export default function AppSettingsScreen() {
  const t = useT();
  const user = useQuery(api.users.currentUser);
  const updatePreferences = useMutation(api.users.updatePreferences);
  const [timerSound, setTimerSound] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [reminders, setReminders] = useState(false);
  const [remindersDenied, setRemindersDenied] = useState(false);
  const [reminderHour, setReminderHour] = useState(DEFAULT_REMINDER_HOUR);
  const [reminderMinute, setReminderMinute] = useState(
    DEFAULT_REMINDER_MINUTE,
  );
  const [languageOpen, setLanguageOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([
        getTimerSoundEnabled(),
        getHapticsEnabled(),
        getRemindersEnabled(),
        getReminderTime(),
        hasReminderPermissions(),
      ]).then(
        ([
          soundEnabled,
          hapticsEnabled,
          remindersEnabled,
          reminderTime,
          permitted,
        ]) => {
          if (!alive) return;
          setTimerSound(soundEnabled);
          setHaptics(hapticsEnabled);
          setReminders(remindersEnabled);
          setReminderHour(reminderTime.hour);
          setReminderMinute(reminderTime.minute);
          setRemindersDenied(remindersEnabled && !permitted);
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

  const onRemindersChange = async (value: boolean) => {
    if (value) {
      const granted = await requestReminderPermissions();
      if (!granted) {
        setReminders(false);
        setRemindersDenied(true);
        await setRemindersEnabled(false);
        void resyncSessionReminders();
        return;
      }
      setRemindersDenied(false);
      setReminders(true);
      await setRemindersEnabled(true);
      void resyncSessionReminders();
      return;
    }
    setReminders(false);
    setRemindersDenied(false);
    await setRemindersEnabled(false);
    void resyncSessionReminders();
  };

  const saveReminderTime = async (hour: number, minute: number) => {
    setReminderHour(hour);
    setReminderMinute(minute);
    await setReminderTime(hour, minute);
    void resyncSessionReminders();
  };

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
            title={t("settings.reminders")}
            subtitle={
              remindersDenied
                ? t("settings.remindersDeniedSubtitle")
                : t("settings.remindersSubtitle")
            }
            icon={icons.bell}
            showChevron={false}
            right={
              <ThemedSwitch
                accessibilityLabel={t("settings.reminders")}
                value={reminders}
                onValueChange={(value) => {
                  void onRemindersChange(value);
                }}
              />
            }
          />
          {reminders ? (
            <ListRow
              title={t("settings.reminderTime")}
              icon={icons.clock}
              right={formatReminderTime(reminderHour, reminderMinute)}
              onPress={() => setTimeOpen(true)}
            />
          ) : null}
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

      <Sheet visible={timeOpen} onDismiss={() => setTimeOpen(false)} size="fit">
        <Stack gap="md" style={styles.sheetBody}>
          <Text variant="title">{t("settings.reminderTime")}</Text>
          <Stack gap="sm" style={styles.timeRow}>
            <Stepper
              label={t("settings.reminderHour")}
              value={reminderHour}
              min={0}
              max={23}
              onChange={(hour) => {
                void saveReminderTime(hour, reminderMinute);
              }}
              format={(value) => String(value).padStart(2, "0")}
              variant="tile"
              style={styles.timeStepper}
            />
            <Stepper
              label={t("settings.reminderMinute")}
              value={reminderMinute}
              min={0}
              max={59}
              onChange={(minute) => {
                void saveReminderTime(reminderHour, minute);
              }}
              format={(value) => String(value).padStart(2, "0")}
              variant="tile"
              style={styles.timeStepper}
            />
          </Stack>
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
  timeRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  timeStepper: {
    flex: 1,
  },
});
