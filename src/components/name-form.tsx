import { useState } from "react";
import { Stack } from "@/components/stack";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";

type Props = {
  label: string;
  placeholder?: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<void> | void;
  onCancel: () => void;
};

export function NameForm({
  label,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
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
    <Stack gap="sm">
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
        label={submitLabel}
        loading={saving}
        disabled={!name.trim()}
        onPress={() => {
          void submit();
        }}
      />
      <Button label="Cancel" variant="ghost" onPress={onCancel} />
    </Stack>
  );
}
