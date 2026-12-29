import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { PressableScale } from './PressableScale';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  chevron?: boolean;
};

export function ListRow({
  icon,
  label,
  value,
  onPress,
  danger = false,
  chevron,
}: Props) {
  const { colors } = useTheme();
  const showChevron = chevron ?? Boolean(onPress);

  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={label}
      style={{ minHeight: 56 }}
    >
      {/* PressableScale className'ni qo'llamaydi — qator ichidagi layout shu yerda. */}
      <View className="flex-row items-center py-[8px]">
        <View
          className={`h-[36px] w-[36px] items-center justify-center rounded-pill ${
            danger ? 'bg-bad-soft' : 'bg-brand-soft'
          }`}
        >
          <Ionicons name={icon} size={18} color={danger ? colors.bad : colors.ink} />
        </View>

        <View className="mx-[12px] flex-1">
          <Text
            numberOfLines={1}
            className={`text-[15px] ${danger ? 'text-bad' : 'text-ink'}`}
          >
            {label}
          </Text>
          {value ? (
            <Text numberOfLines={1} className="mt-[2px] text-[13px] text-muted">
              {value}
            </Text>
          ) : null}
        </View>

        {showChevron ? (
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        ) : null}
      </View>
    </PressableScale>
  );
}
