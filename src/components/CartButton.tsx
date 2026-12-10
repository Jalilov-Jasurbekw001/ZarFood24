import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

type Props = {
  count: number;
  onPress: () => void;
  /** Rasm/cover ustida ishlatilganda qorong'i fon + oq ikonka. */
  inverted?: boolean;
};

/** 40px glass doira. */
export function CartButton({ count, onPress, inverted = false }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={t('home.openCart')}
      style={({ pressed }) => ({
        backgroundColor: inverted ? glass.scrim : glass.bgStrong,
        borderWidth: 1,
        borderColor: inverted ? 'rgba(255, 255, 255, 0.22)' : glass.border,
        opacity: pressed ? 0.85 : 1,
      })}
      className="relative h-[40px] w-[40px] items-center justify-center rounded-pill"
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
  );
}
