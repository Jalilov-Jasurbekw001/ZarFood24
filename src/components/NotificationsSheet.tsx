import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NOTIFICATIONS, type NotificationKind } from '../mock/notifications';
import { useNotificationsStore } from '../store/notifications';
import { themeVars, useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassContainer, ModalScope } from './GlassContainer';
import { Text } from './Text';

type Props = {
  open: boolean;
  onClose: () => void;
};

const DURATION = 240;
const COMPACT_HEIGHT = 700;
const MAX_PANEL_WIDTH = 560;

const styles = StyleSheet.create({
  panelWrap: {
    width: '100%',
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  ghostBtn: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: 8,
  },
});

export function NotificationsSheet({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { colors, glass, resolved } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const compact = height < COMPACT_HEIGHT;

  const readIds = useNotificationsStore((state) => state.readIds);
  const markRead = useNotificationsStore((state) => state.markRead);
  const markAllRead = useNotificationsStore((state) => state.markAllRead);
  const unreadCount = NOTIFICATIONS.filter((item) => !readIds.includes(item.id)).length;

  const panelMaxHeight = Math.max(280, height - Math.max(insets.top, 12) - 24);

  const translateY = useSharedValue(0);
  const backdrop = useSharedValue(0);
  const [mounted, setMounted] = useState(false);
  const wasOpen = useRef(false);
  const openRef = useRef(open);

  if (open && !mounted) {
    setMounted(true);
  }

  const handleClosed = useCallback(() => {
    if (!openRef.current) setMounted(false);
  }, []);

  useEffect(() => {
    openRef.current = open;
    if (open) {
      if (!wasOpen.current) {
        translateY.value = Math.max(height, 1);
        translateY.value = withTiming(0, { duration: DURATION });
        backdrop.value = withTiming(1, { duration: DURATION });
      }
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      translateY.value = withTiming(Math.max(height, 1), { duration: DURATION });
      backdrop.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(handleClosed)();
      });
    }
  }, [open, height, translateY, backdrop, handleClosed]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  const paddingX = compact ? 14 : 16;

  const kindStyle = (kind: NotificationKind, unread: boolean) => {
    if (kind === 'order') {
      return {
        icon: 'bicycle-outline' as const,
        color: colors.brandInk,
        bg: unread ? colors.brandSoft : colors.sunken,
      };
    }
    if (kind === 'promo') {
      return {
        icon: 'pricetag-outline' as const,
        color: colors.good,
        bg: unread ? colors.goodSoft : colors.sunken,
      };
    }
    return {
      icon: 'storefront-outline' as const,
      color: colors.info,
      bg: unread ? colors.infoSoft : colors.sunken,
    };
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <ModalScope>
        <View className="flex-1 justify-end" style={themeVars(colors)}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, backdropStyle, { backgroundColor: glass.scrim }]}
          />

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={StyleSheet.absoluteFill}
          />

          <Animated.View
            accessibilityViewIsModal
            style={[
              styles.panelWrap,
              panelStyle,
              {
                maxHeight: panelMaxHeight,
                maxWidth: width >= 600 ? MAX_PANEL_WIDTH : undefined,
                alignSelf: 'center',
              },
            ]}
          >
            <GlassContainer
              tone="strong"
              edge="top"
              radius={RADIUS.xl}
              padding={0}
              blur={48}
              shadow
              shrink
              tint={
                resolved === 'dark'
                  ? 'rgba(8, 12, 24, 0.78)'
                  : 'rgba(255, 255, 255, 0.62)'
              }
            >
              <View className="items-center pb-[6px] pt-[10px]">
                <View
                  className="h-[4px] w-[44px] rounded-pill"
                  style={{ backgroundColor: glass.borderStrong }}
                />
              </View>

              <View
                className="flex-row items-center justify-between"
                style={{
                  paddingHorizontal: paddingX + 4,
                  paddingBottom: compact ? 10 : 12,
                  paddingTop: 2,
                }}
              >
                <View className="mr-[8px] flex-1 flex-row items-center">
                  <View
                    className="mr-[8px] h-[38px] w-[38px] items-center justify-center rounded-pill"
                    style={{
                      backgroundColor: glass.accentBg,
                      borderWidth: 1,
                      borderColor: glass.accentBorder,
                    }}
                  >
                    <Ionicons name="notifications" size={18} color={colors.brandInk} />
                  </View>
                  <Text
                    numberOfLines={1}
                    className="flex-1 font-bold text-ink"
                    style={{ fontSize: compact ? 18 : 20, lineHeight: compact ? 22 : 24 }}
                  >
                    {t('notifications.title')}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                  className="h-[38px] w-[38px]"
                  style={[
                    styles.iconBtn,
                    { borderColor: glass.border, backgroundColor: glass.bg },
                  ]}
                >
                  <Ionicons name="close" size={19} color={colors.ink} />
                </Pressable>
              </View>

              <View className="h-[1px] w-full" style={{ backgroundColor: glass.border }} />

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: paddingX,
                  paddingTop: 12,
                  paddingBottom: Math.max(insets.bottom, 16) + 8,
                }}
              >
                {unreadCount > 0 ? (
                  <View className="mb-[10px] flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View
                        className="h-[8px] w-[8px] rounded-pill"
                        style={{ backgroundColor: colors.brand }}
                      />
                      <Text className="ml-[6px] text-[12px] font-medium text-muted">
                        {t('notifications.unread', { count: unreadCount })}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => markAllRead(NOTIFICATIONS.map((item) => item.id))}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityLabel={t('notifications.markAllRead')}
                      className="active:opacity-70"
                      style={[
                        styles.ghostBtn,
                        { borderColor: glass.accentBorder, backgroundColor: glass.accentBg },
                      ]}
                    >
                      <Ionicons
                        name="checkmark-done-outline"
                        size={14}
                        color={colors.brandInk}
                      />
                      <Text className="ml-[4px] text-[11px] font-semibold text-brand-ink">
                        {t('notifications.markAllRead')}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                {NOTIFICATIONS.map((item) => {
                  const unread = !readIds.includes(item.id);
                  const kind = kindStyle(item.kind, unread);
                  const title = t(item.titleKey);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => markRead(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={title}
                      style={[
                        styles.item,
                        {
                          borderColor: unread ? glass.accentBorder : glass.border,
                          backgroundColor: unread ? glass.accentBg : glass.bg,
                        },
                      ]}
                    >
                      <View
                        className="h-[40px] w-[40px] items-center justify-center rounded-pill"
                        style={{ backgroundColor: kind.bg }}
                      >
                        <Ionicons name={kind.icon} size={19} color={kind.color} />
                      </View>
                      <View className="ml-[10px] flex-1">
                        <View className="flex-row items-center">
                          <Text
                            numberOfLines={1}
                            className="mr-[6px] flex-1 text-[14px] text-ink"
                            style={{ fontWeight: unread ? '700' : '500' }}
                          >
                            {title}
                          </Text>
                          {unread ? (
                            <View
                              className="h-[8px] w-[8px] rounded-pill"
                              style={{ backgroundColor: colors.brand }}
                            />
                          ) : null}
                        </View>
                        <Text className="mt-[2px] text-[12px] leading-[16px] text-muted">
                          {t(item.bodyKey)}
                        </Text>
                        <Text
                          className="mt-[6px] text-[11px]"
                          style={{ color: unread ? colors.brandInk : colors.muted }}
                        >
                          {t(item.timeKey)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </GlassContainer>
          </Animated.View>
        </View>
      </ModalScope>
    </Modal>
  );
}
