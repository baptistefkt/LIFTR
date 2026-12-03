import { StyleSheet } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { spacing } from "@/theme";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function LimitationsStep({ value, onChange }: Props) {
  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">Injuries & limitations</Text>
        <Text variant="bodySecondary">
          Optional notes help LIFTR stay cautious with progression. This is not
          medical advice — skip if you prefer.
        </Text>
      </Stack>
      <TextField
        label="Notes (optional)"
        value={value}
        onChangeText={onChange}
        placeholder="e.g. Sensitive right shoulder on overhead work"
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
