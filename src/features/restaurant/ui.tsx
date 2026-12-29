import {
  createContext,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { MaterialIcons } from "@expo/vector-icons";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export const light = {
  bg: "#FFF8F0",
  card: "#FFFFFF",
  ink: "#111827",
  muted: "#64748B",
  line: "#E2E8F0",
  outline: "#CBD5E1",
  subtle: "#F8FAFC",
  brand: "#C24D00",
  brandSoft: "#FFEDE5",
  orange: "#FF7A00",
  success: "#15803D",
  successSoft: "#DCFCE7",
  warning: "#B45309",
  warningSoft: "#FEF3C7",
  info: "#1D4ED8",
  infoSoft: "#DBEAFE",
  danger: "#B91C1C",
  dangerSoft: "#FEE2E2",
  neutral: "#64748B",
  neutralSoft: "#F1F5F9",
};
export const dark: typeof light = {
  bg: "#101827",
  card: "#1E293B",
  ink: "#F8FAFC",
  muted: "#94A3B8",
  line: "#2B374B",
  outline: "#3C475A",
  subtle: "#162032",
  brand: "#FF9A49",
  brandSoft: "#522300",
  orange: "#FF7A00",
  success: "#4ADE80",
  successSoft: "#052E16",
  warning: "#FBBF24",
  warningSoft: "#451A03",
  info: "#60A5FA",
  infoSoft: "#172554",
  danger: "#F87171",
  dangerSoft: "#450A0A",
  neutral: "#94A3B8",
  neutralSoft: "#263143",
};
export type Palette = typeof light;
export type Tone =
  "warning" | "success" | "info" | "danger" | "neutral" | "brand";
export const PaletteContext = createContext(light);
export const usePalette = () => useContext(PaletteContext);
export type IconName = ComponentProps<typeof MaterialIcons>["name"];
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
  return <MaterialIcons name={name} size={size} color={color ?? p.ink} />;
}
export function T({
  children,
  size = 14,
  bold = false,
  muted = false,
  color,
  style,
  weight,
  numeric = false,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  muted?: boolean;
  color?: string;
  style?: TextStyle;
  weight?: "medium" | "semi" | "bold";
  numeric?: boolean;
}) {
  const p = usePalette();
  const family =
    weight === "medium"
      ? "Inter_500Medium"
      : weight === "semi"
        ? "Inter_600SemiBold"
        : weight === "bold" || bold
          ? "Inter_700SemiBold"
          : "Inter_400Regular";
  return (
    <Text
      style={[
        styles.text,
        {
          fontSize: size,
          lineHeight: Math.ceil(size * 1.36),
          color: color ?? (muted ? p.muted : p.ink),
          fontFamily: family,
          letterSpacing: size >= 20 ? -0.35 : 0,
        },
        numeric && { fontVariant: ["tabular-nums"] },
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
      style={[
        styles.card,
        { backgroundColor: p.card, borderColor: p.line },
        p.bg === light.bg && {
          shadowColor: "#111827",
          shadowOpacity: 0.035,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
        },
        style,
      ]}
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
  return <View style={[styles.row, style]}>{children}</View>;
}
export function Line() {
  const p = usePalette();
  return (
    <View
      style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.line }}
    />
  );
}
export function toneColors(p: Palette, tone: Tone) {
  switch (tone) {
    case "brand":
      return [p.brand, p.brandSoft];
    case "warning":
      return [p.warning, p.warningSoft];
    case "success":
      return [p.success, p.successSoft];
    case "info":
      return [p.info, p.infoSoft];
    case "danger":
      return [p.danger, p.dangerSoft];
    default:
      return [p.neutral, p.neutralSoft];
  }
}
export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: Tone;
}) {
  const p = usePalette();
  const [ink, bg] = toneColors(p, tone);
  return (
    <View
      style={{
        alignSelf: "flex-start",
        maxWidth: "100%",
        backgroundColor: bg,
        borderRadius: 20,
        paddingVertical: 3,
        paddingHorizontal: 8,
      }}
    >
      <T size={11} weight="semi" color={ink}>
        {label}
      </T>
    </View>
  );
}
export type ButtonVariant =
  | "primary"
  | "outline"
  | "danger"
  | "dangerSolid"
  | "success"
  | "info"
  | "quiet";
export function Button({
  label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  style,
  small = false,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: ViewStyle;
  small?: boolean;
}) {
  const p = usePalette();
  const solid = {
    primary: "#C24D00",
    dangerSolid: "#DC2626",
    success: "#15803D",
    info: "#1D4ED8",
  } as const;
  const bg =
    variant in solid
      ? solid[variant as keyof typeof solid]
      : variant === "danger"
        ? p.dangerSoft
        : variant === "quiet"
          ? "transparent"
          : p.card;
  const color =
    variant in solid
      ? "#FFFFFF"
      : variant === "danger"
        ? p.danger
        : variant === "quiet"
          ? p.brand
          : p.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor: variant === "outline" ? p.line : "transparent",
          opacity: disabled ? 0.46 : pressed ? 0.78 : 1,
          minHeight: small ? 44 : 52,
          paddingHorizontal: small ? 8 : 14,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={small ? 17 : 21} color={color} />}
      <T
        weight="semi"
        size={small ? 12 : 14}
        color={color}
        style={{ textAlign: "center" }}
      >
        {label}
      </T>
    </Pressable>
  );
}
export function IconButton({
  name,
  label,
  onPress,
  notification = false,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  notification?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? p.line : p.card,
          borderWidth: 1,
          borderColor: p.line,
        },
      ]}
    >
      <Icon name={name} size={22} />
      {notification && (
        <View
          style={{
            position: "absolute",
            right: 8,
            top: 7,
            width: 8,
            height: 8,
            borderRadius: 5,
            backgroundColor: p.orange,
            borderWidth: 1,
            borderColor: p.card,
          }}
        />
      )}
    </Pressable>
  );
}
export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{
        minHeight: 44,
        minWidth: 48,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 48,
          height: 28,
          borderRadius: 16,
          padding: 3,
          backgroundColor: value ? "#16A34A" : p.outline,
          alignItems: value ? "flex-end" : "flex-start",
        }}
      >
        <View
          style={{
            height: 22,
            width: 22,
            borderRadius: 11,
            backgroundColor: "#FFFFFF",
            elevation: 1,
          }}
        />
      </View>
    </Pressable>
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
    <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
      <T size={16} weight="semi" style={{ flex: 1 }}>
        {title}
      </T>
      {action && onPress && (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={{
            minHeight: 44,
            flexDirection: "row",
            gap: 3,
            alignItems: "center",
          }}
        >
          <T size={12} weight="semi" color={p.brand}>
            {action}
          </T>
          <Icon name="arrow-forward" size={15} color={p.brand} />
        </Pressable>
      )}
    </Row>
  );
}
export function Search({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const p = usePalette();
  return (
    <Row
      style={{
        borderWidth: 1,
        borderColor: p.line,
        backgroundColor: p.card,
        borderRadius: 12,
        paddingHorizontal: 12,
        minHeight: 44,
      }}
    >
      <Icon name="search" color={p.muted} size={22} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        value={value}
        onChangeText={onChange}
        style={{
          flex: 1,
          minWidth: 0,
          color: p.ink,
          fontSize: 14,
          fontFamily: "Inter_400Regular",
          paddingVertical: 10,
        }}
      />
      {value !== "" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Qidiruvni tozalash"
          onPress={() => onChange("")}
          style={{
            width: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="close" color={p.muted} />
        </Pressable>
      )}
    </Row>
  );
}
export function Chips({
  items,
  value,
  onChange,
  counts,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
  counts?: Record<string, number>;
}) {
  const p = usePalette();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 8, alignItems: "center" }}
    >
      {items.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityState={{ selected: value === item }}
          onPress={() => onChange(item)}
          style={{
            minHeight: 44,
            justifyContent: "center",
            paddingVertical: 4,
          }}
        >
          <View
            style={{
              backgroundColor: value === item ? "#C24D00" : p.card,
              borderWidth: 1,
              borderColor: value === item ? "#C24D00" : p.line,
              paddingHorizontal: 13,
              paddingVertical: 9,
              borderRadius: 24,
            }}
          >
            <T
              size={12}
              weight="semi"
              color={value === item ? "#FFF" : p.muted}
            >
              {item}
              {counts?.[item] !== undefined ? ` (${counts[item]})` : ""}
            </T>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
export function Notice({
  icon,
  title,
  body,
  tone = "info",
}: {
  icon: IconName;
  title?: string;
  body: string;
  tone?: Tone;
}) {
  const p = usePalette();
  const [ink, bg] = toneColors(p, tone);
  return (
    <View
      style={{ backgroundColor: bg, borderRadius: 12, padding: 12, gap: 5 }}
    >
      <Row style={{ alignItems: "flex-start", gap: 6 }}>
        <Icon name={icon} size={20} color={ink} />
        <View style={{ flex: 1, gap: 3 }}>
          {title && (
            <T weight="semi" color={ink}>
              {title}
            </T>
          )}
          <T size={13}>{body}</T>
        </View>
      </Row>
    </View>
  );
}
export function Empty({ label = "Buyurtmalar topilmadi" }: { label?: string }) {
  const p = usePalette();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 32 }}>
      <Icon name="inbox" size={36} color={p.muted} />
      <T weight="semi">{label}</T>
    </Card>
  );
}
export function Footer({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <View
      style={{
        backgroundColor: p.card,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderColor: p.line,
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}
const styles = StyleSheet.create({
  text: { flexShrink: 1, includeFontPadding: false },
  card: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  button: {
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    flexDirection: "row",
    gap: 6,
  },
});
