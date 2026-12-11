/* Reanimated shared values are intentionally mutated; React Compiler lint disagrees. */
/* eslint-disable react-hooks/immutability */
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "@/lib/haptics";
import { Icon, icons } from "@/components/icon";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, typography, useThemedStyles } from "@/theme";

export type ReorderItem = {
  id: string;
  title: string;
  subtitle?: string;
};

type Props = {
  /** Current order. Re-render with the new order after `onReorder` fires. */
  items: ReorderItem[];
  onReorder: (orderedIds: string[]) => void;
  /** Lets the parent freeze its scroll view while a row is being dragged. */
  onDragActiveChange?: (active: boolean) => void;
};

/** Fixed row pitch (row + gap). Fixed height keeps the drag maths trivial. */
const ROW = 68;
const GAP = spacing.xs;
const SPRING = { damping: 22, stiffness: 260, mass: 0.7 } as const;

function toSlots(items: ReorderItem[]) {
  const slots: Record<string, number> = {};
  items.forEach((item, index) => {
    slots[item.id] = index;
  });
  return slots;
}

/**
 * Drag-to-reorder list. Rows are absolutely positioned by slot; the dragged row
 * follows the finger on the UI thread and neighbours spring out of the way.
 * Grab the handle on the right to drag.
 */
export function ReorderList({ items, onReorder, onDragActiveChange }: Props) {
  const slots = useSharedValue<Record<string, number>>(toSlots(items));

  // Re-sync after the parent applies a drop (or replaces the list).
  const signature = items.map((item) => item.id).join("|");
  useEffect(() => {
    slots.value = toSlots(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on order
  }, [signature, slots]);

  const handleDrop = (finalSlots: Record<string, number>) => {
    const ordered = Object.keys(finalSlots).sort(
      (a, b) => finalSlots[a]! - finalSlots[b]!,
    );
    onReorder(ordered);
  };

  return (
    <View style={{ height: items.length * ROW - GAP }}>
      {items.map((item, index) => (
        <ReorderRow
          key={item.id}
          item={item}
          initialSlot={index}
          count={items.length}
          slots={slots}
          onDrop={handleDrop}
          onDragActiveChange={onDragActiveChange}
        />
      ))}
    </View>
  );
}

function ReorderRow({
  item,
  initialSlot,
  count,
  slots,
  onDrop,
  onDragActiveChange,
}: {
  item: ReorderItem;
  initialSlot: number;
  count: number;
  slots: SharedValue<Record<string, number>>;
  onDrop: (slots: Record<string, number>) => void;
  onDragActiveChange?: (active: boolean) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const id = item.id;
  const y = useSharedValue(initialSlot * ROW);
  const startY = useSharedValue(0);
  const dragging = useSharedValue(false);
  const lift = useDerivedValue(() =>
    withTiming(dragging.value ? 1 : 0, { duration: 140 }),
  );

  // Neighbours (and this row after a drop) glide to their slot.
  useAnimatedReaction(
    () => slots.value[id],
    (slot) => {
      if (slot === undefined || dragging.value) return;
      y.value = withSpring(slot * ROW, SPRING);
    },
  );

  // JS-thread callbacks; the gesture reaches them through scheduleOnRN.
  const notifyBegin = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDragActiveChange?.(true);
  };
  const notifyEnd = (finalSlots: Record<string, number>) => {
    onDragActiveChange?.(false);
    onDrop(finalSlots);
  };

  const pan = Gesture.Pan()
    .onBegin(() => {
      dragging.value = true;
      startY.value = y.value;
      scheduleOnRN(notifyBegin);
    })
    .onUpdate((event) => {
      const max = (count - 1) * ROW;
      const next = Math.min(Math.max(startY.value + event.translationY, 0), max);
      y.value = next;

      const target = Math.min(Math.max(Math.round(next / ROW), 0), count - 1);
      const current = slots.value[id];
      if (current === undefined || target === current) return;

      const updated: Record<string, number> = {};
      for (const key in slots.value) {
        const slot = slots.value[key]!;
        // Whoever sat in the target slot trades places with the dragged row.
        updated[key] = slot === target ? current : slot;
      }
      updated[id] = target;
      slots.value = updated;
      scheduleOnRN(tick);
    })
    .onFinalize(() => {
      dragging.value = false;
      const slot = slots.value[id] ?? initialSlot;
      y.value = withSpring(slot * ROW, SPRING);
      scheduleOnRN(notifyEnd, slots.value);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: y.value },
      { scale: 1 + lift.value * 0.025 },
    ],
    zIndex: dragging.value ? 10 : 0,
    shadowOpacity: lift.value * 0.35,
    elevation: lift.value * 8,
  }));

  return (
    <Animated.View style={[styles.row, animatedStyle]}>
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        {item.subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {item.subtitle}
          </Text>
        ) : null}
      </View>
      <GestureDetector gesture={pan}>
        <View
          style={styles.handle}
          accessibilityRole="adjustable"
          accessibilityLabel={`Reorder ${item.title}`}
          hitSlop={8}
        >
          <Icon name={icons.dragHandle} size={20} tone="muted" />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

function tick() {
  void Haptics.selectionAsync();
}

function createStyles(colors: ColorTokens) {
  return {
  row: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    height: ROW - GAP,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.md,
    borderCurve: "continuous" as const,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    shadowOpacity: 0,
  },
  copy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  title: {
    fontSize: typography.size.body,
  },
  handle: {
    width: 56,
    height: "100%",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  };
}
