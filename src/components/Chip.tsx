import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassContainer } from './GlassContainer';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  label: string;
  icon: IconName;
  active?: boolean;
  onPress?: () => void;
};

/**
 * Kategoriya tanlovi: 64px glass doira + pastda yorliq.
 * Tanlanganda `tone="accent"` — orange fon va orange border.
 */
export function Chip({ label, icon, active = false, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <View className="items-center" style={{ width: 80 }}>
        <GlassContainer
          tone={active ? 'accent' : 'default'}
          radius={RADIUS.md}
          padding={0}
          style={{ width: 64, height: 64 }}
        >
          <View className="items-center justify-center" style={{ width: 64, height: 64 }}>
            <Ionicons name={icon} size={26} color={active ? colors.brandInk : colors.ink} />
          </View>
        </GlassContainer>
        <Text
          numberOfLines={2}
          className="mt-[8px] text-center text-[12px]"
          style={{
            minHeight: 28,
            lineHeight: 14,
            includeFontPadding: false,
            color: active ? colors.ink : colors.muted,
          }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
