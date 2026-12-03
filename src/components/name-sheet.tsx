import { useState } from "react";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { useT } from "@/providers/i18n-provider";

type Props = {
  visible: boolean;
  title: string;
  label: string;
  placeholder?: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<void> | void;
  onCancel: () => void;
};

/** Bottom sheet that asks for a single name (program, session). */
export function NameSheet({
  visible,
  title,
  label,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      <NameFormBody
        title={title}
        label={label}
        placeholder={placeholder}
        submitLabel={submitLabel}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </Sheet>
  );
}

function NameFormBody({
  title,
  label,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const t = useT();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="md">
      <Text variant="title">{title}</Text>
      <TextField
        label={label}
        placeholder={placeholder}
        value={name}
        onChangeText={setName}
        autoFocus
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => {
          void submit();
        }}
      />
      <Button
        size="lg"
        label={submitLabel}
        loading={saving}
        disabled={!name.trim()}
        onPress={() => {
          void submit();
        }}
      />
      <Button label={t("common.cancel")} variant="tertiary" onPress={onCancel} />
    </Stack>
  );
}
