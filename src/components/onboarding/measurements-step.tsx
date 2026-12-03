import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Stepper } from "@/components/stepper";

type Props = {
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
  units: "metric" | "imperial";
  onBirthYearChange: (year: number | null) => void;
  onWeightKgChange: (kg: number | null) => void;
  onHeightCmChange: (cm: number | null) => void;
  /** Defaults to onboarding copy; pass editor copy from the preferences screen. */
  hint?: string;
};

const nowYear = new Date().getFullYear();
const DEFAULT_BIRTH_YEAR = 1995;
const DEFAULT_WEIGHT_KG = 75;
const DEFAULT_HEIGHT_CM = 175;

function kgToLb(kg: number): number {
  return Math.round(kg * 2.2046226218);
}

function lbToKg(lb: number): number {
  return Math.round((lb / 2.2046226218) * 10) / 10;
}

function cmToIn(cm: number): number {
  return Math.round(cm / 2.54);
}

function inToCm(inches: number): number {
  return Math.round(inches * 2.54);
}

export function MeasurementsStep({
  birthYear,
  weightKg,
  heightCm,
  units,
  onBirthYearChange,
  onWeightKgChange,
  onHeightCmChange,
  hint = "Change any value to save measurements. Skip this step to leave them blank.",
}: Props) {
  const imperial = units === "imperial";
  const weightDisplay = weightKg == null ? null : imperial ? kgToLb(weightKg) : weightKg;
  const heightDisplay =
    heightCm == null ? null : imperial ? cmToIn(heightCm) : Math.round(heightCm);

  return (
    <Stack gap="md">
      <Stack gap="xxs">
        <Text variant="title">Optional measurements</Text>
        <Text variant="bodySecondary">
          All optional. Stored in metric for consistency; display follows your
          unit preference.
        </Text>
      </Stack>

      <Stepper
        label="Birth year"
        value={birthYear ?? DEFAULT_BIRTH_YEAR}
        onChange={(year) => onBirthYearChange(year)}
        min={1920}
        max={nowYear}
        variant="tile"
      />

      <Stepper
        label={imperial ? "Weight (lb)" : "Weight (kg)"}
        value={
          weightDisplay ??
          (imperial ? kgToLb(DEFAULT_WEIGHT_KG) : DEFAULT_WEIGHT_KG)
        }
        onChange={(value) =>
          onWeightKgChange(imperial ? lbToKg(value) : value)
        }
        min={imperial ? 66 : 30}
        max={imperial ? 660 : 300}
        step={imperial ? 1 : 0.5}
        format={(v) => (imperial ? String(v) : v % 1 === 0 ? String(v) : v.toFixed(1))}
        variant="tile"
      />

      <Stepper
        label={imperial ? "Height (in)" : "Height (cm)"}
        value={
          heightDisplay ??
          (imperial ? cmToIn(DEFAULT_HEIGHT_CM) : DEFAULT_HEIGHT_CM)
        }
        onChange={(value) =>
          onHeightCmChange(imperial ? inToCm(value) : value)
        }
        min={imperial ? 48 : 120}
        max={imperial ? 96 : 230}
        variant="tile"
      />

      <Text variant="caption">{hint}</Text>
    </Stack>
  );
}
