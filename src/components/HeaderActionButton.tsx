import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { Text } from './Text';

type Props = {
  kind: 'notifications' | 'cart';
  count: number;
  label: string;
  onPress?: () => void;
};

/** Compact, blur-free home header action with an accessible, bounded counter. */
export function HeaderActionButton({ kind, count, label, onPress }: Props) {
  const { colors, glass } = useTheme();
  const value = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const active = value > 0;
  const isCart = kind === 'cart';
  const badgeText = value > 99 ? '99+' : String(value);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: String(value) }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isCart ? colors.brandSoft : colors.surface,
          borderColor: isCart ? glass.accentBorder : glass.borderStrong,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}
    >
      <Ionicons
        name={isCart ? 'cart-outline' : 'notifications-outline'}
        size={23}
        color={isCart || active ? colors.brandInk : colors.ink}
      />
      {active ? (
        <View
          pointerEvents="none"
          accessible={false}
          style={[
            styles.badge,
            { backgroundColor: colors.brand, borderColor: colors.cream },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1}
            style={[
              styles.badgeText,
              { color: colors.onBrand },
              badgeText.length > 2 && styles.badgeTextCompact,
            ]}
          >
            {badgeText}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -3,
    minWidth: 22,
    height: 22,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  badgeTextCompact: {
    fontSize: 10,
  },
});
