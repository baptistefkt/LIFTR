import { useEffect, useState } from "react";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { WeekdayPicker } from "@/components/weekday-picker";
import type { ScheduleMode } from "@/lib/schedule-mode";

type Props = {
  visible: boolean;
  title: string;
  submitLabel: string;
  scheduleMode: ScheduleMode;
  initialName?: string;
  initialWeekdays?: number[];
  onSubmit: (input: {
    name: string;
    weekdays: number[];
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
  onSubmit,
  onCancel,
}: Props) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      {visible ? (
        <SessionFormBody
          title={title}
          submitLabel={submitLabel}
          scheduleMode={scheduleMode}
          initialName={initialName}
          initialWeekdays={initialWeekdays}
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
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const [name, setName] = useState(initialName);
  const [weekdays, setWeekdays] = useState<number[]>(initialWeekdays);
  const [saving, setSaving] = useState(false);
  const weekly = scheduleMode === "weekly";

  useEffect(() => {
    setName(initialName);
    setWeekdays(initialWeekdays);
  }, [initialName, initialWeekdays]);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    if (weekly && weekdays.length === 0) return;
    setSaving(true);
    try {
      await onSubmit({
        name: trimmed,
        weekdays: weekly ? weekdays : [],
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="md">
      <Text variant="title">{title}</Text>
      <TextField
        label="Session name"
        placeholder="Push"
        value={name}
        onChangeText={setName}
        autoFocus
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => {
          void submit();
        }}
      />
      {weekly ? (
        <Stack gap="xs">
          <Text variant="label">Schedule</Text>
          <Text variant="bodySecondary">
            Home shows this session on these days.
          </Text>
          <WeekdayPicker value={weekdays} onChange={setWeekdays} />
        </Stack>
      ) : (
        <Text variant="bodySecondary">
          This program uses rotation. Session order decides what’s up next.
        </Text>
      )}
      <Button
        size="lg"
        label={submitLabel}
        loading={saving}
        disabled={!name.trim() || (weekly && weekdays.length === 0)}
        onPress={() => {
          void submit();
        }}
      />
      <Button label="Cancel" variant="tertiary" onPress={onCancel} />
    </Stack>
  );
}
