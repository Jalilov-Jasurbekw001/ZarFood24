import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { useThemeStore } from '../store/theme';

type Mode = 'light' | 'dark' | 'system';

const SEGMENTS: { mode: Mode; icon: keyof typeof Ionicons.glyphMap; labelKey: string }[] = [
  { mode: 'light', icon: 'sunny-outline', labelKey: 'profile.themeLight' },
  { mode: 'dark', icon: 'moon-outline', labelKey: 'profile.themeDark' },
  { mode: 'system', icon: 'settings-outline', labelKey: 'profile.themeSystem' },
];

export function ThemeToggle() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const { width: windowWidth } = useWindowDimensions();

  const containerWidth = Math.min(windowWidth - 32, 360);
  const segmentWidth = containerWidth / SEGMENTS.length;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    const index = SEGMENTS.findIndex((segment) => segment.mode === mode);
    indicatorX.value = withTiming(index * segmentWidth, { duration: 200 });
  }, [mode, segmentWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View
      className="relative flex-row items-center rounded-pill border border-line bg-surface p-[4px]"
      style={{ width: containerWidth, height: 44 }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 4,
            top: 4,
            width: segmentWidth - 8,
            height: 36,
            borderRadius: 999,
            backgroundColor: colors.brandSoft,
          },
          indicatorStyle,
        ]}
      />
      {SEGMENTS.map((segment) => {
        const active = mode === segment.mode;
        return (
          <Pressable
            key={segment.mode}
            onPress={() => setMode(segment.mode)}
            accessibilityRole="button"
            accessibilityLabel={t(segment.labelKey)}
            accessibilityState={{ selected: active }}
            className="z-10 flex-1 flex-row items-center justify-center gap-[6px]"
            style={{ height: 36 }}
          >
            <Ionicons
              name={segment.icon}
              size={16}
              color={active ? colors.brandInk : colors.muted}
            />
            <Text
              numberOfLines={1}
              className="text-[12px] font-medium"
              style={{ color: active ? colors.brandInk : colors.muted }}
            >
              {t(segment.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}