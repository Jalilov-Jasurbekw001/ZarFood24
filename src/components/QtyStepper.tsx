import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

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
  const buttonStyle = { width: size, height: size, borderRadius: size / 2 };
  const minusDisabled = value <= min;
  const plusDisabled = value >= max;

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
            accessibilityRole="button"
            accessibilityLabel={t('qty.minus')}
            style={({ pressed }) => [
              buttonStyle,
              {
                backgroundColor: glass.bgStrong,
                borderWidth: 1,
                borderColor: glass.border,
                opacity: minusDisabled ? 0.4 : pressed ? 0.8 : 1,
              },
            ]}
            className="items-center justify-center"
          >
            <Ionicons name="remove" size={18} color={colors.ink} />
          </Pressable>
          <Text className="min-w-[24px] text-center font-semibold text-[15px] text-ink">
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
        accessibilityRole="button"
        accessibilityLabel={t('qty.plus')}
        style={({ pressed }) => [
          buttonStyle,
          {
            backgroundColor: colors.brand,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.24)',
            opacity: plusDisabled ? 0.4 : pressed ? 0.85 : 1,
          },
        ]}
        className="items-center justify-center"
      >
        <Ionicons name="add" size={18} color={colors.onBrand} />
      </Pressable>
    </View>
  );
}
