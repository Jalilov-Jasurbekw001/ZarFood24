import Ionicons from '@expo/vector-icons/Ionicons';
import { forwardRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';

type Props = {
  testID?: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  onSubmitEditing?: () => void;
  returnKeyType?: 'done' | 'next';
};

export type OtpInputRef = ComponentRef<typeof TextInput>;

/** Web'da brauzerning qora focus ramkasi o'rniga maydonning o'z oltin ramkasi ishlaydi. */
const webFocusReset = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

/** 6 xonali bir martalik kod maydoni (raqamli klaviatura, one-time-code). */
export const OtpInput = forwardRef<OtpInputRef, Props>(function OtpInput(
  { testID, label, value, onChangeText, error, onSubmitEditing, returnKeyType = 'done' },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const borderColor = hasError ? colors.bad : focused ? colors.brand : colors.line;

  return (
    <View>
      <Text className="mb-[6px] text-[13px] font-medium text-ink">{label}</Text>
      <View
        style={[
          styles.box,
          {
            borderColor,
            borderWidth: hasError || focused ? 2 : 1,
            backgroundColor: colors.sunken,
            shadowColor: hasError ? colors.bad : colors.brand,
            shadowOpacity: focused ? 0.22 : 0,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
          },
        ]}
      >
        <TextInput
          ref={ref}
          testID={testID}
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, 6))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={label}
          accessibilityHint={error}
          aria-invalid={hasError}
          underlineColorAndroid="transparent"
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          placeholder="••••••"
          placeholderTextColor={colors.muted}
          className="text-center font-semibold text-ink"
          style={[styles.input, webFocusReset]}
        />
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
  box: {
    justifyContent: 'center',
    minHeight: 60,
    borderRadius: RADIUS.md,
  },
  input: {
    width: '100%',
    minWidth: 0,
    minHeight: 58,
    paddingVertical: 12,
    paddingLeft: 10,
    letterSpacing: 10,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 24,
    textAlign: 'center',
  },
});
