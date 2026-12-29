import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

import { light as hapticsLight } from '../lib/haptics';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  min?: number;
  max?: number;
  size?: number;
};

/** 36 px doira + 8 px hitSlop >= 44 px teginish maydoni. */
const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

function tap() {
  hapticsLight();
}

export function QtyStepper({
  value,
  onMinus,
  onPlus,
  min = 0,
  max = 20,
  size = 40,
}: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  // className + style funksiyasi birga web'da qo'llanmaydi — hizalash shu yerda.
  const buttonStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  const minusDisabled = value <= min;
  const plusDisabled = value >= max;
  // Kichik o'lchamda (masalan savat qatorida) ikonka va raqam ham ixchamroq.
  const small = size < 36;
  const iconSize = small ? 16 : 18;

  return (
    <View className="flex-row items-center">
      {value > 0 ? (
        <>
          <Pressable
            onPress={() => {
              if (minusDisabled) return;
              tap();
              onMinus();
            }}
            hitSlop={HIT_SLOP}
            disabled={minusDisabled}
            accessibilityRole="button"
            accessibilityLabel={t('qty.minus')}
            accessibilityState={{ disabled: minusDisabled }}
            style={({ pressed }) => [
              buttonStyle,
              {
                backgroundColor: glass.bgStrong,
                borderWidth: 1,
                borderColor: glass.borderStrong,
                opacity: minusDisabled ? 0.4 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="remove" size={iconSize} color={colors.ink} />
          </Pressable>
          <Text
            className="min-w-[24px] text-center font-semibold text-[15px] text-ink"
            style={small ? { fontSize: 14 } : undefined}
          >
            {value}
          </Text>
        </>
      ) : null}

      <Pressable
        onPress={() => {
          if (plusDisabled) return;
          tap();
          onPlus();
        }}
        hitSlop={HIT_SLOP}
        disabled={plusDisabled}
        accessibilityRole="button"
        accessibilityLabel={t('qty.plus')}
        accessibilityState={{ disabled: plusDisabled }}
        style={({ pressed }) => [
          buttonStyle,
          {
            backgroundColor: colors.brand,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.24)',
            opacity: plusDisabled ? 0.4 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name="add" size={iconSize} color={colors.onBrand} />
      </Pressable>
    </View>
  );
}
