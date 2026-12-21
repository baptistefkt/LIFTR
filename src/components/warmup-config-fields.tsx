import { View } from "react-native";
import { Chip } from "@/components/chip";
import { Stack } from "@/components/stack";
import { Stepper } from "@/components/stepper";
import { Text } from "@/components/text";
import { ThemedSwitch } from "@/components/themed-switch";
import {
  WARMUP_DURATION_MAX,
  WARMUP_DURATION_MIN,
  WARMUP_TYPES,
  type WarmupConfig,
} from "@/domain/warmup/config";
import { useT } from "@/providers/i18n-provider";
import { useThemedStyles, spacing } from "@/theme";
import type { ColorTokens } from "@/providers/theme-provider";

type Props = {
  value: WarmupConfig;
  onChange: (next: WarmupConfig) => void;
};

export function WarmupConfigFields({ value, onChange }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);

  return (
    <Stack gap="sm">
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text variant="label">{t("warmupConfig.enabled")}</Text>
          <Text variant="caption">{t("warmupConfig.enabledHint")}</Text>
        </View>
        <ThemedSwitch
          accessibilityLabel={t("warmupConfig.enabled")}
          value={value.enabled}
          onValueChange={(enabled) => onChange({ ...value, enabled })}
        />
      </View>
      {value.enabled ? (
        <>
          <Stepper
            label={t("warmupConfig.duration")}
            value={value.durationMin}
            min={WARMUP_DURATION_MIN}
            max={WARMUP_DURATION_MAX}
            step={1}
            format={(minutes) => t("warmupConfig.minutes", { count: minutes })}
            onChange={(durationMin) => onChange({ ...value, durationMin })}
          />
          <Stack gap="xs">
            <Text variant="label">{t("warmupConfig.type")}</Text>
            <View style={styles.chips}>
              {WARMUP_TYPES.map((type) => (
                <Chip
                  key={type}
                  label={t(`warmupConfig.types.${type}`)}
                  selected={value.type === type}
                  onPress={() => onChange({ ...value, type })}
                />
              ))}
            </View>
          </Stack>
          <View style={styles.row}>
            <Text variant="label">{t("warmupConfig.band")}</Text>
            <ThemedSwitch
              accessibilityLabel={t("warmupConfig.band")}
              value={value.band}
              onValueChange={(band) => onChange({ ...value, band })}
            />
          </View>
          <View style={styles.row}>
            <Text variant="label">{t("warmupConfig.rope")}</Text>
            <ThemedSwitch
              accessibilityLabel={t("warmupConfig.rope")}
              value={value.rope}
              onValueChange={(rope) => onChange({ ...value, rope })}
            />
          </View>
          <Text variant="caption">{t("warmupConfig.generatedHint")}</Text>
        </>
      ) : null}
    </Stack>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    row: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      gap: spacing.sm,
    },
    copy: {
      flex: 1,
      gap: 2,
    },
    chips: {
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: spacing.xs,
    },
  };
}
