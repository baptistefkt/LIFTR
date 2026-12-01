import { Tabs } from "expo-router";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { colors, typography } from "@/theme";

const tabs = [
  {
    name: "home",
    title: "LIFTR",
    ios: "house.fill",
    android: "home",
  },
  {
    name: "programs",
    title: "Programs",
    ios: "list.bullet.rectangle.fill",
    android: "view_list",
  },
  {
    name: "progress",
    title: "Progress",
    ios: "chart.bar.fill",
    android: "bar_chart",
  },
  {
    name: "profile",
    title: "Profile",
    ios: "person.fill",
    android: "person",
  },
] as const satisfies readonly {
  name: string;
  title: string;
  ios: SFSymbol;
  android: AndroidSymbol;
}[];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: typography.size.xs,
          fontWeight: typography.weight.medium,
        },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              <SymbolView
                name={{ ios: tab.ios, android: tab.android, web: tab.android }}
                tintColor={color}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
