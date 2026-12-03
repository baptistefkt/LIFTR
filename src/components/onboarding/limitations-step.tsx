import { StyleSheet } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function LimitationsStep({ value, onChange }: Props) {
  const t = useT();
  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">{t("onboarding.limitationsTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.limitationsBody")}</Text>
      </Stack>
      <TextField
        label={t("onboarding.notes")}
        value={value}
        onChangeText={onChange}
        placeholder={t("onboarding.notesPlaceholder")}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        maxLength={500}
        style={styles.notes}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  notes: {
    minHeight: 120,
    paddingVertical: spacing.sm,
  },
});
