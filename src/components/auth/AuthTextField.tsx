import Ionicons from '@expo/vector-icons/Ionicons';
import { forwardRef, useEffect, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';

type Props = Omit<TextInputProps, 'style' | 'className'> & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  error?: string;
  /** Maydon ustidagi o'ng havola (masalan "Parolni unutdingizmi?"). */
  labelRight?: ReactNode;
  /** Input ichining o'ng tomoni: ko'z tugmasi kabi. */
  rightSlot?: ReactNode;
};

/**
 * Auth formalari uchun yagona matn maydoni — suzuvchi label bilan.
 *
 *  - bo'sh va fokus yo'q: label maydon ichida placeholder vazifasini o'taydi;
 *  - fokus yoki qiymat bor: label yuqoriga silliq suzadi, rang brand bo'ladi;
 *  - xato: qizil chegara + pastda ikonka va matn (faqat rang emas — a11y);
 *  - fokus: brand chegara + yumshoq halqa (focus ring).
 */
export type AuthTextInputRef = ComponentRef<typeof TextInput>;

/** Web'da brauzerning qora focus ramkasi o'rniga maydonning o'z oltin ramkasi ishlaydi. */
const webFocusReset = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

export const AuthTextField = forwardRef<AuthTextInputRef, Props>(function AuthTextField(
  {
    label,
    icon,
    error,
    labelRight,
    rightSlot,
    onFocus,
    onBlur,
    accessibilityLabel,
    editable = true,
    value,
    ...rest
  },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const hasValue = value !== undefined && value !== null && String(value).length > 0;
  const floated = focused || hasValue;
  const borderColor = hasError ? colors.bad : focused ? colors.brand : colors.line;

  const float = useSharedValue(floated ? 1 : 0);

  useEffect(() => {
    float.set(withTiming(floated ? 1 : 0, { duration: 160 }));
  }, [floated, float]);

  const labelStyle = useAnimatedStyle(() => ({
    top: interpolate(float.value, [0, 1], [17, 7]),
    fontSize: interpolate(float.value, [0, 1], [15, 11]),
    lineHeight: interpolate(float.value, [0, 1], [20, 14]),
  }));

  const labelColor = hasError ? colors.bad : focused ? colors.brandInk : colors.muted;

  return (
    <View>
      {labelRight ? (
        <View className="mb-[6px] flex-row justify-end">{labelRight}</View>
      ) : null}

      <View
        style={[
          styles.field,
          {
            borderColor,
            borderWidth: hasError || focused ? 2 : 1.5,
            backgroundColor: colors.sunken,
            opacity: editable ? 1 : 0.6,
            shadowColor: hasError ? colors.bad : colors.brand,
            shadowOpacity: focused ? 0.24 : 0,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 0 },
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={hasError ? colors.bad : focused ? colors.brandInk : colors.muted}
        />

        <Animated.Text
          pointerEvents="none"
          numberOfLines={1}
          style={[styles.floatingLabel, { color: labelColor }, labelStyle]}
        >
          {label}
        </Animated.Text>

        <TextInput
          ref={ref}
          {...rest}
          value={value}
          editable={editable}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error}
          aria-invalid={hasError}
          underlineColorAndroid="transparent"
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          // Label placeholder vazifasini bajaradi — ustma-ust tushmasin.
          placeholder=" "
          placeholderTextColor="transparent"
          maxFontSizeMultiplier={1.2}
          className="flex-1 text-[15px] text-ink"
          style={[styles.input, webFocusReset]}
        />
        {rightSlot}
      </View>

      {hasError ? (
        <View
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          className="mt-[6px] flex-row items-center"
        >
          <Ionicons name="alert-circle" size={14} color={colors.bad} />
          <Text className="ml-[6px] flex-1 text-[12px] leading-[16px] text-bad">{error}</Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
  },
  floatingLabel: {
    position: 'absolute',
    left: 42,
    right: 8,
    fontFamily: 'Inter_500Medium',
  },
  input: {
    flex: 1,
    // Web'da flex ichidagi input o'zining standart kengligidan kichraymaydi —
    // o'ng tomondagi tugma (ko'z) kesilib ketmasligi uchun.
    minWidth: 0,
    marginLeft: 10,
    paddingTop: 21,
    paddingBottom: 5,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
});
