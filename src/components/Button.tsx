import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from './Text';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type Variant = 'primary' | 'ghost' | 'danger';
type Size = 'md' | 'lg';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  testID?: string;
};

const HEIGHT: Record<Size, number> = { md: 48, lg: 56 };
const PADDING_X: Record<Size, number> = { md: 16, lg: 24 };
const LABEL: Record<Size, string> = { md: 'text-[14px]', lg: 'text-[16px]' };

/**
 * Ilovadagi yagona tugma.
 *
 * primary: #FF7A00 gradient + yorug'lik chizig'i + to'q sariq soya.
 * ghost:   shisha fon + 1px chegara, to'q sariq matn.
 * danger:  yumshoq qizil fon, qizil matn (buzg'unchi amallar uchun).
 *
 * `className` tashqi View'da — web'da className bilan birga kelgan function
 * style qo'llanmaydi va tugma balandligi/radiusini yo'qotadi.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className,
  testID,
}: Props) {
  const { colors, glass } = useTheme();
  const primary = variant === 'primary';
  const danger = variant === 'danger';
  const inactive = disabled || loading;
  const labelColor = primary ? colors.onBrand : danger ? colors.bad : colors.brandInk;

  return (
    // Soya tashqi View'da: Pressable'da `overflow: hidden` bor va Android'da
    // elevation soya o'sha chegara ichida kesilib ko'rinmay ketadi.
    <View
      className={className}
      style={{
        borderRadius: RADIUS.md,
        // O'chirilgan asosiy tugmada fon Pressable ichida (opacity bilan birga so'nadi).
        backgroundColor: primary && !inactive ? colors.brand : 'transparent',
        // Soya faqat faol asosiy (orange) tugmada — ghost/danger/o'chiq tugmalar soyasiz.
        shadowColor: primary ? colors.brand : glass.shadowColor,
        shadowOpacity: primary && !inactive ? 0.34 : 0,
        shadowRadius: primary && !inactive ? 20 : 0,
        shadowOffset: { width: 0, height: primary && !inactive ? 10 : 0 },
        elevation: primary && !inactive ? 8 : 0,
      }}
    >
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: loading }}
        style={({ pressed }) => ({
          // minHeight: font-scale kattalashganda tugma yorliq bilan o'sadi,
          // matn qirqilib ketmaydi (webda font-scale doim 1.0).
          minHeight: HEIGHT[size],
          paddingHorizontal: PADDING_X[size],
          borderRadius: RADIUS.md,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: primary ? 0 : 1,
          borderColor: danger ? 'transparent' : glass.borderStrong,
          backgroundColor: primary ? colors.brand : danger ? colors.badSoft : glass.bg,
          opacity: inactive ? 0.4 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !inactive ? 0.985 : 1 }],
        })}
      >
        {primary ? (
          <>
            <LinearGradient
              colors={[colors.brand, colors.brandDeep]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.35)',
              }}
            />
          </>
        ) : null}

        {loading ? (
          <ActivityIndicator size="small" color={labelColor} />
        ) : (
          <Text numberOfLines={1} className={`font-semibold ${LABEL[size]}`} style={{ color: labelColor }}>
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
}
