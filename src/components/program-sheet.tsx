import { useEffect, useState } from "react";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { SegmentedControl } from "@/components/segmented-control";
import {
  scheduleModeOptions,
  type ScheduleMode,
} from "@/lib/schedule-mode";
import { useT } from "@/providers/i18n-provider";

type Props = {
  visible: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialScheduleMode?: ScheduleMode;
  onSubmit: (input: {
    name: string;
    scheduleMode: ScheduleMode;
  }) => Promise<void> | void;
  onCancel: () => void;
};

/** Create a program: name + weekly vs rotation mode. */
export function ProgramSheet({
  visible,
  title,
  submitLabel,
  initialName = "",
  initialScheduleMode = "rotation",
  onSubmit,
  onCancel,
}: Props) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      {visible ? (
        <ProgramFormBody
          title={title}
          submitLabel={submitLabel}
          initialName={initialName}
          initialScheduleMode={initialScheduleMode}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      ) : null}
    </Sheet>
  );
}

function ProgramFormBody({
  title,
  submitLabel,
  initialName = "",
  initialScheduleMode = "rotation",
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const t = useT();
  const [name, setName] = useState(initialName);
  const [scheduleMode, setScheduleMode] =
    useState<ScheduleMode>(initialScheduleMode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(initialName);
    setScheduleMode(initialScheduleMode);
  }, [initialName, initialScheduleMode]);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSubmit({ name: trimmed, scheduleMode });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="md">
      <Text variant="title">{title}</Text>
      <TextField
        label={t("programSheet.name")}
        placeholder={t("programSheet.placeholder")}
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
        <Text variant="label">{t("programSheet.scheduling")}</Text>
        <SegmentedControl
          options={scheduleModeOptions()}
          value={scheduleMode}
          onChange={setScheduleMode}
        />
        <Text variant="bodySecondary">
          {scheduleMode === "weekly"
            ? t("programSheet.weeklyHint")
            : t("programSheet.rotationHint")}
        </Text>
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
      <Button
        label={t("common.cancel")}
        variant="tertiary"
        onPress={onCancel}
      />
    </Stack>
  );
}
