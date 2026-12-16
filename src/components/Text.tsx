import { createContext, useContext } from 'react';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

type Props = TextProps & { className?: string };

const NestedText = createContext(false);

const WEIGHTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700SemiBold',
} as const;

function classWeight(className: string): string | null {
  if (className.includes('font-bold')) return WEIGHTS.bold;
  if (className.includes('font-semibold')) return WEIGHTS.semibold;
  if (className.includes('font-medium')) return WEIGHTS.medium;
  return null;
}

function styleWeight(fontWeight: unknown): string | null {
  if (fontWeight === '700' || fontWeight === '800' || fontWeight === '900' || fontWeight === 700) {
    return WEIGHTS.bold;
  }
  if (fontWeight === '600' || fontWeight === 600) return WEIGHTS.semibold;
  if (fontWeight === '500' || fontWeight === 500) return WEIGHTS.medium;
  return null;
}

/**
 * Ilovadagi yagona matn komponenti: barcha matnlar Inter shriftida chiqadi.
 * Tailwind `font-*` klasslari va `fontWeight` uslubiga qarab Inter og'irligi tanlanadi.
 * Ichki (nested) Text ota matnning shriftini meros oladi.
 */
/**
 * Android foydalanuvchi shrift o'lchamini 1.3 ga ko'tarishi mumkin —
 * cheklanmasa qattiq balandlikdagi tugma/tablar qirqilib ketadi (webda
 * font-scale doim 1.0, shuning uchun localhostda bu farq ko'rinmaydi).
 * Standart cap 1.3; aniq kichik elementlar (medalyon raqami) 1 beradi.
 */
const DEFAULT_MAX_FONT_SCALE = 1.3;

export function Text({ className = '', style, maxFontSizeMultiplier, ...rest }: Props) {
  const nested = useContext(NestedText);
  const flat = StyleSheet.flatten(style) ?? {};
  const explicit = classWeight(className) ?? styleWeight(flat.fontWeight);
  const fontFamily = explicit ?? (nested ? null : WEIGHTS.regular);
  return (
    <NestedText.Provider value>
      <RNText
        maxFontSizeMultiplier={maxFontSizeMultiplier ?? DEFAULT_MAX_FONT_SCALE}
        {...rest}
        className={className}
        style={[
          style,
          fontFamily ? { fontFamily } : null,
          flat.fontWeight ? { fontWeight: undefined } : null,
        ]}
      />
    </NestedText.Provider>
  );
}
