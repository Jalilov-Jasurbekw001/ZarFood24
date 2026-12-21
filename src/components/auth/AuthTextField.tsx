import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';

type Props = Omit<TextInputProps, 'style' | 'className'> & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  error?: string;
  /** Label qatorining o'ng tomoni: havola yoki almashtirish tugmasi. */
  labelRight?: ReactNode;
  /** Input ichining o'ng tomoni: ko'z tugmasi kabi. */
  rightSlot?: ReactNode;
};

/**
 * Auth formalari uchun yagona matn maydoni.
 *
 * Holatlar: oddiy (line), fokus (brand chegara + yumshoq halqa),
 * xato (qizil chegara + xabar). Xato va fokus hech qachon faqat rang
 * bilan emas — xato yonida ikonka va matn ham bor (a11y).
 */
export type AuthTextInputRef = ComponentRef<typeof TextInput>;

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
    ...rest
  },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const borderColor = hasError ? colors.bad : focused ? colors.brand : colors.line;

  return (
    <View>
      <View className="mb-[6px] flex-row items-center justify-between">
        <Text className="text-[13px] font-medium text-ink">{label}</Text>
        {labelRight}
      </View>

      <View
        style={[
          styles.field,
          {
            borderColor,
            borderWidth: hasError || focused ? 2 : 1,
            backgroundColor: colors.sunken,
            opacity: editable ? 1 : 0.6,
            shadowColor: hasError ? colors.bad : colors.brand,
            shadowOpacity: focused ? 0.22 : 0,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={hasError ? colors.bad : focused ? colors.brandInk : colors.muted}
        />
        <TextInput
          ref={ref}
          {...rest}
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
          placeholderTextColor={colors.muted}
          maxFontSizeMultiplier={1.2}
          className="flex-1 text-[15px] text-ink"
          style={styles.input}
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
    minHeight: 52,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    // Web'da flex ichidagi input o'zining standart kengligidan kichraymaydi —
    // o'ng tomondagi tugma (ko'z) kesilib ketmasligi uchun.
    minWidth: 0,
    marginLeft: 8,
    paddingVertical: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
});
