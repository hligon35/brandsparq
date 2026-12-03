import { Ionicons } from "@expo/vector-icons";
import { useState, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/theme/tokens";
import { displayValue, progressValue } from "@/shared/presentation";
export { displayDate } from "@/shared/presentation";
type Tone = "info" | "warning" | "error" | "success";
const tones = {
  info: colors.primary,
  warning: colors.warning,
  error: colors.danger,
  success: colors.success,
};
/** Values wrap independently at large text sizes; labels remain attached to their values. */
export function Facts({
  items,
}: {
  items: Array<{ label: string; value: string | number | null | undefined }>;
}) {
  return (
    <View style={styles.facts}>
      {items.map((item) => (
        <View key={item.label} style={styles.fact}>
          <Text style={styles.label}>{item.label}</Text>
          <Text selectable style={styles.value}>
            {displayValue(item.value)}
          </Text>
        </View>
      ))}
    </View>
  );
}
export function InfoPanel({
  title,
  children,
  tone = "info",
}: PropsWithChildren<{ title: string; tone?: Tone }>) {
  return (
    <View
      style={[styles.panel, { borderLeftColor: tones[tone] }]}
      accessibilityRole={tone === "error" || tone === "warning" ? "alert" : undefined}
    >
      <View style={styles.heading}>
        <Ionicons
          accessible={false}
          name={
            tone === "success"
              ? "checkmark-circle-outline"
              : tone === "info"
                ? "information-circle-outline"
                : "alert-circle-outline"
          }
          size={20}
          color={tones[tone]}
        />
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}
/** Read-only secondary guidance. Critical warnings belong in an always-visible InfoPanel. */
export function HelpDetails({ title, children }: PropsWithChildren<{ title: string }>) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.help}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={(event) => {
          event.stopPropagation();
          setOpen(!open);
        }}
        style={styles.toggle}
      >
        <Ionicons
          accessible={false}
          name="information-circle-outline"
          size={19}
          color={colors.primary}
        />
        <Text style={[styles.title, { flex: 1 }]}>{title}</Text>
        <Ionicons
          accessible={false}
          name={open ? "chevron-up" : "chevron-down"}
          size={17}
          color={colors.muted}
        />
      </Pressable>
      <View style={[styles.body, { display: open ? "flex" : "none" }]}>{children}</View>
    </View>
  );
}
export function ProgressMeter({
  label,
  completed,
  total,
}: {
  label: string;
  completed: number | null | undefined;
  total: number | null | undefined;
}) {
  const value = progressValue(completed, total);
  return (
    <View style={styles.body}>
      <View style={styles.heading}>
        <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
        <Text style={styles.value}>{value === null ? "Awaiting progress" : `${value}%`}</Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={
          value === null
            ? { text: "Awaiting progress" }
            : { min: 0, max: 100, now: value, text: `${completed} of ${total}` }
        }
        style={styles.track}
      >
        <View style={[styles.fill, { width: value === null ? "0%" : `${value}%` }]} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 8, minWidth: 0 },
  fact: {
    flexBasis: 120,
    flexGrow: 1,
    minWidth: 0,
    backgroundColor: colors.surface2,
    borderRadius: radius.sm,
    padding: 10,
    gap: 4,
  },
  label: { fontSize: 11, fontWeight: "700", color: colors.muted },
  value: { fontSize: 14, fontWeight: "700", color: colors.text, flexShrink: 1 },
  panel: {
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    padding: 12,
    gap: 8,
    backgroundColor: colors.surface2,
    minWidth: 0,
  },
  heading: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  title: { fontSize: 13, fontWeight: "700", color: colors.text, flexShrink: 1 },
  body: { gap: 8, minWidth: 0 },
  help: { gap: 8, minWidth: 0 },
  toggle: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  track: { height: 7, backgroundColor: colors.border, borderRadius: 8, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primary, borderRadius: 8 },
});
