import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { useThemeStore } from '../store/theme';

type Mode = 'light' | 'dark' | 'system';

const SEGMENTS: { mode: Mode; icon: keyof typeof Ionicons.glyphMap; labelKey: string }[] = [
  { mode: 'light', icon: 'sunny-outline', labelKey: 'profile.themeLight' },
  { mode: 'dark', icon: 'moon-outline', labelKey: 'profile.themeDark' },
  { mode: 'system', icon: 'settings-outline', labelKey: 'profile.themeSystem' },
];

/** Segmentlar orasidagi ichki bo'shliq (px). */
const GAP = 4;

/**
 * Light / dark / system tanlagichi.
 *
 * Kenglik ota-elementdan o'lchanadi (windowWidth emas) — aks holda karta
 * ichida tugma chetga chiqib ketadi.
 */
export function ThemeToggle() {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);

  const [trackWidth, setTrackWidth] = useState(0);
  const segmentWidth = trackWidth > 0 ? (trackWidth - GAP * 2) / SEGMENTS.length : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    const index = SEGMENTS.findIndex((segment) => segment.mode === mode);
    if (segmentWidth > 0) {
      indicatorX.value = withTiming(index * segmentWidth, { duration: 200 });
    }
  }, [mode, segmentWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      className="relative w-full flex-row items-center rounded-pill p-[4px]"
      style={{
        height: 48,
        borderWidth: 1,
        borderColor: glass.border,
        backgroundColor: glass.bg,
      }}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: GAP,
              top: GAP,
              width: segmentWidth,
              height: 48 - GAP * 2 - 2,
              borderRadius: 999,
              backgroundColor: colors.brandSoft,
            },
            indicatorStyle,
          ]}
        />
      ) : null}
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
            style={{ height: 38 }}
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
