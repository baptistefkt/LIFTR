import { useState } from "react";
import { ScrollView } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { WeekdayPicker } from "@/components/weekday-picker";
import { WarmupConfigFields } from "@/components/warmup-config-fields";
import {
  DEFAULT_WARMUP_CONFIG,
  type WarmupConfig,
} from "@/domain/warmup/config";
import type { ScheduleMode } from "@/lib/schedule-mode";
import { useT } from "@/providers/i18n-provider";

type Props = {
  visible: boolean;
  title: string;
  submitLabel: string;
  scheduleMode: ScheduleMode;
  initialName?: string;
  initialWeekdays?: number[];
  initialWarmup?: WarmupConfig;
  onSubmit: (input: {
    name: string;
    weekdays: number[];
    warmup: WarmupConfig;
  }) => Promise<void> | void;
  onCancel: () => void;
};

/** Create / edit a session. Weekdays only for weekly programs. */
export function SessionSheet({
  visible,
  title,
  submitLabel,
  scheduleMode,
  initialName = "",
  initialWeekdays = [],
  initialWarmup = DEFAULT_WARMUP_CONFIG,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      {visible ? (
        <SessionFormBody
          key={`${initialName}|${initialWeekdays.join(",")}|${scheduleMode}|${initialWarmup.enabled}|${initialWarmup.durationMin}|${initialWarmup.type}|${initialWarmup.band}|${initialWarmup.rope}`}
          title={title}
          submitLabel={submitLabel}
          scheduleMode={scheduleMode}
          initialName={initialName}
          initialWeekdays={initialWeekdays}
          initialWarmup={initialWarmup}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      ) : null}
    </Sheet>
  );
}

function SessionFormBody({
  title,
  submitLabel,
  scheduleMode,
  initialName = "",
  initialWeekdays = [],
  initialWarmup = DEFAULT_WARMUP_CONFIG,
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const t = useT();
  const [name, setName] = useState(initialName);
  const [weekdays, setWeekdays] = useState<number[]>(initialWeekdays);
  const [warmup, setWarmup] = useState<WarmupConfig>(initialWarmup);
  const [saving, setSaving] = useState(false);
  const weekly = scheduleMode === "weekly";

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    if (weekly && weekdays.length === 0) return;
    setSaving(true);
    try {
      await onSubmit({
        name: trimmed,
        weekdays: weekly ? weekdays : [],
        warmup,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Stack gap="md">
        <Text variant="title">{title}</Text>
        <TextField
          label={t("sessionSheet.name")}
          placeholder={t("sessionSheet.placeholder")}
          value={name}
          onChangeText={setName}
          // Editing: keep the keyboard away from the warm-up settings.
          autoFocus={!initialName}
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => {
            void submit();
          }}
        />
        {weekly ? (
          <Stack gap="xs">
            <Text variant="label">{t("sessionSheet.schedule")}</Text>
            <Text variant="bodySecondary">{t("sessionSheet.weeklyHint")}</Text>
            <WeekdayPicker value={weekdays} onChange={setWeekdays} />
          </Stack>
        ) : (
          <Text variant="bodySecondary">{t("sessionSheet.rotationHint")}</Text>
        )}
        <WarmupConfigFields value={warmup} onChange={setWarmup} />
        <Button
          size="lg"
          label={submitLabel}
          loading={saving}
          disabled={!name.trim() || (weekly && weekdays.length === 0)}
          onPress={() => {
            void submit();
          }}
        />
        <Button label={t("common.cancel")} variant="tertiary" onPress={onCancel} />
      </Stack>
    </ScrollView>
  );
}
