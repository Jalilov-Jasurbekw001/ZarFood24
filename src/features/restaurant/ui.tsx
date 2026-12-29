import {
  createContext,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";
export const light = {
  bg: "#FFF8F0",
  card: "#FFFFFF",
  ink: "#172033",
  muted: "#626B79",
  line: "#E9E1D8",
  brand: "#C24D00",
  brandSoft: "#FFF0DC",
  success: "#167447",
  successSoft: "#E7F5EB",
  info: "#215FA8",
  infoSoft: "#E8F0FC",
  danger: "#B42332",
  dangerSoft: "#FCE9E9",
  neutral: "#626B79",
  neutralSoft: "#F0F1F3",
};
export const dark = {
  bg: "#101827",
  card: "#1E293B",
  ink: "#F6F7FB",
  muted: "#B5C0D0",
  line: "#354258",
  brand: "#F9A05B",
  brandSoft: "#422A20",
  success: "#83D9A5",
  successSoft: "#203F37",
  info: "#9CC7FF",
  infoSoft: "#233D60",
  danger: "#FFA5AA",
  dangerSoft: "#462832",
  neutral: "#B5C0D0",
  neutralSoft: "#354258",
};
export type Palette = typeof light;
export const PaletteContext = createContext(light);
export const usePalette = () => useContext(PaletteContext);
export type IconName = ComponentProps<typeof Ionicons>["name"];
export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const p = usePalette();
  return <Ionicons name={name} size={size} color={color ?? p.ink} />;
}
export function T({
  children,
  size = 14,
  bold = false,
  muted = false,
  color,
  style,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  muted?: boolean;
  color?: string;
  style?: TextStyle;
}) {
  const p = usePalette();
  return (
    <Text
      style={[
        s.text,
        {
          fontSize: size,
          color: color ?? (muted ? p.muted : p.ink),
          fontFamily: bold ? "Inter_700SemiBold" : "Inter_400Regular",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const p = usePalette();
  return (
    <View
      style={[s.card, { backgroundColor: p.card, borderColor: p.line }, style]}
    >
      {children}
    </View>
  );
}
export function Row({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[s.row, style]}>{children}</View>;
}
export function Gap({ size = 10 }: { size?: number }) {
  return <View style={{ height: size }} />;
}
export function Line() {
  const p = usePalette();
  return (
    <View
      style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.line }}
    />
  );
}
export function Button({
  label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: "primary" | "outline" | "danger" | "quiet";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const p = usePalette();
  const color =
    variant === "primary"
      ? "#FFFFFF"
      : variant === "danger"
        ? p.danger
        : p.brand;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor:
            variant === "primary"
              ? "#C24D00"
              : variant === "danger"
                ? p.dangerSoft
                : variant === "quiet"
                  ? "transparent"
                  : p.card,
          borderColor: variant === "outline" ? p.line : "transparent",
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={color} />}
      <T bold color={color} style={{ textAlign: "center" }}>
        {label}
      </T>
    </Pressable>
  );
}
export function IconButton({
  name,
  label,
  onPress,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        s.iconButton,
        { backgroundColor: pressed ? p.line : p.card, borderColor: p.line },
      ]}
    >
      <Icon name={name} />
    </Pressable>
  );
}
export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "warning" | "success" | "info" | "danger" | "neutral";
}) {
  const p = usePalette();
  const pair =
    tone === "warning"
      ? [p.brand, p.brandSoft]
      : tone === "success"
        ? [p.success, p.successSoft]
        : tone === "info"
          ? [p.info, p.infoSoft]
          : tone === "danger"
            ? [p.danger, p.dangerSoft]
            : [p.neutral, p.neutralSoft];
  return (
    <View
      style={{
        backgroundColor: pair[1],
        borderRadius: 8,
        paddingVertical: 5,
        paddingHorizontal: 8,
        alignSelf: "flex-start",
        maxWidth: "100%",
      }}
    >
      <T size={11} bold color={pair[0]}>
        {label}
      </T>
    </View>
  );
}
export function Section({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  const p = usePalette();
  return (
    <Row
      style={{
        justifyContent: "space-between",
        flexWrap: "wrap",
        marginTop: 4,
      }}
    >
      <T size={18} bold style={{ flexShrink: 1 }}>
        {title}
      </T>
      {action && onPress && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <T bold color={p.brand}>
            {action}
          </T>
        </Pressable>
      )}
    </Row>
  );
}
export const s = StyleSheet.create({
  text: { flexShrink: 1 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  button: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 7,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
