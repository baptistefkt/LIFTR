import { NativeTabs } from "expo-router/native-tabs";
import { colors, typography } from "@/theme";

export default function TabsLayout() {
  return (
    <NativeTabs
      tintColor={colors.primary}
      backgroundColor={colors.bgElevated}
      indicatorColor={colors.bgMuted}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: {
          fontSize: typography.size.xs,
          fontWeight: typography.weight.medium,
          color: colors.textMuted,
        },
        selected: {
          fontSize: typography.size.xs,
          fontWeight: typography.weight.medium,
          color: colors.primary,
        },
      }}
      iconColor={{
        default: colors.textMuted,
        selected: colors.primary,
      }}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>LIFTR</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Label>Programs</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.bullet.rectangle.fill" md="view_list" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
