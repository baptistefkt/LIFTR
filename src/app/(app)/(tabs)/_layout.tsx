import { NativeTabs } from "expo-router/native-tabs";
import { typography } from "@/theme";
import { useT } from "@/providers/i18n-provider";
import { useColors } from "@/providers/theme-provider";

export default function TabsLayout() {
  const t = useT();
  const colors = useColors();

  return (
    <NativeTabs
      tintColor={colors.accent}
      backgroundColor={colors.bg}
      shadowColor={colors.hairline}
      indicatorColor={colors.accentSoft}
      rippleColor={colors.accentSoft}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: {
          fontFamily: typography.family.semibold,
          fontSize: typography.size.eyebrow,
          color: colors.textMuted,
        },
        selected: {
          fontFamily: typography.family.bold,
          fontSize: typography.size.eyebrow,
          color: colors.accent,
        },
      }}
      iconColor={{
        default: colors.textMuted,
        selected: colors.accent,
      }}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>{t("tabs.home")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          md="home"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Label>
          {t("tabs.programs")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "square.stack", selected: "square.stack.fill" }}
          md="layers"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>
          {t("tabs.progress")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "chart.bar", selected: "chart.bar.fill" }}
          md="bar_chart"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>
          {t("tabs.profile")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
