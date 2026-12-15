import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassContainer } from './GlassContainer';

type Props = {
  count: number;
  onPress: () => void;
  /** Rasm/cover ustida ishlatilganda qorong'i fon + oq ikonka. */
  inverted?: boolean;
};

/**
 * 40px glass doira.
 *
 * Fon `GlassContainer`da — Pressable'ning `style` funksiyasi nativewind
 * className bilan birga web'da qo'llanmay, tugma fonsiz qolib ketardi.
 */
export function CartButton({ count, onPress, inverted = false }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <GlassContainer
      tone="strong"
      appearance={inverted ? 'dark' : 'theme'}
      radius={RADIUS.pill}
      padding={0}
      tint={inverted ? 'rgba(8, 12, 24, 0.5)' : undefined}
      style={{ width: 40, height: 40 }}
    >
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('home.openCart')}
        className="relative h-[40px] w-[40px] items-center justify-center"
      >
        <Ionicons
          name="cart-outline"
          size={20}
          color={inverted ? colors.white : colors.ink}
        />
        {count > 0 ? (
          <View className="absolute right-[1px] top-[1px] h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-brand px-[4px]">
            <Text
              className="font-semibold text-[10px] leading-[14px]"
              style={{ color: colors.onBrand }}
            >
              {count}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </GlassContainer>
  );
}
