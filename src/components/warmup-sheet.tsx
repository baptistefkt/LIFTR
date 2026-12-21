import { useState } from "react";
import { ScrollView } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { WarmupConfigFields } from "@/components/warmup-config-fields";
import type { WarmupConfig } from "@/domain/warmup/config";
import { useT } from "@/providers/i18n-provider";

type Props = {
  visible: boolean;
  initialValue: WarmupConfig;
  onSubmit: (value: WarmupConfig) => Promise<void> | void;
  onCancel: () => void;
};

/** Edit a session's warm-up settings. Dismissing discards the draft. */
export function WarmupSheet({ visible, onCancel, ...form }: Props) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      {visible ? <WarmupForm {...form} onCancel={onCancel} /> : null}
    </Sheet>
  );
}

function WarmupForm({
  initialValue,
  onSubmit,
  onCancel,
}: Omit<Props, "visible">) {
  const t = useT();
  const [value, setValue] = useState(initialValue);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (saving) return;
    setSaving(true);
    try {
      await onSubmit(value);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Stack gap="md">
        <Text variant="title">{t("sessionEdit.warmup")}</Text>
        <WarmupConfigFields value={value} onChange={setValue} />
        <Button
          size="lg"
          label={t("common.save")}
          loading={saving}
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
    </ScrollView>
  );
}
