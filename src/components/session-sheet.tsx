import { useEffect, useState } from "react";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { WeekdayPicker } from "@/components/weekday-picker";

type Props = {
  visible: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialWeekdays?: number[];
  onSubmit: (input: {
    name: string;
    weekdays: number[];
  }) => Promise<void> | void;
  onCancel: () => void;
};

/** Create / edit a session: name + optional weekday schedule. */
export function SessionSheet({
  visible,
  title,
  submitLabel,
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
  initialName = "",
  initialWeekdays = [],
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const [name, setName] = useState(initialName);
  const [weekdays, setWeekdays] = useState<number[]>(initialWeekdays);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(initialName);
    setWeekdays(initialWeekdays);
  }, [initialName, initialWeekdays]);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSubmit({ name: trimmed, weekdays });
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
      <Stack gap="xs">
        <Text variant="label">Schedule</Text>
        <Text variant="bodySecondary">
          Optional weekdays for Home “today”. Leave empty to use rotation only.
        </Text>
        <WeekdayPicker value={weekdays} onChange={setWeekdays} />
      </Stack>
      <Button
        size="lg"
        label={submitLabel}
        loading={saving}
        disabled={!name.trim()}
        onPress={() => {
          void submit();
        }}
      />
      <Button label="Cancel" variant="tertiary" onPress={onCancel} />
    </Stack>
  );
}
