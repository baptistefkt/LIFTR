import { StyleSheet, View } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Chip } from "@/components/chip";
import {
  AVAILABLE_EQUIPMENT,
  type AvailableEquipment,
} from "@/domain/equipment";
import { equipmentDisplayName } from "@/i18n/display";
import { spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";

type Props = {
  value: AvailableEquipment[];
  onChange: (equipment: AvailableEquipment[]) => void;
};

export function EquipmentStep({ value, onChange }: Props) {
  const t = useT();

  function toggle(item: AvailableEquipment) {
    if (value.includes(item)) {
      onChange(value.filter((current) => current !== item));
    } else {
      onChange([...value, item]);
    }
  }

  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">{t("onboarding.equipmentTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.equipmentBody")}</Text>
      </Stack>

      <View style={styles.chips}>
        {AVAILABLE_EQUIPMENT.map((item) => (
          <Chip
            key={item}
            label={equipmentDisplayName(item)}
            selected={value.includes(item)}
            onPress={() => toggle(item)}
          />
        ))}
      </View>
    </Stack>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
});
