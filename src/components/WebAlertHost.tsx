import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { subscribeAlert, type AlertButton, type AlertRequest } from '../lib/alert';
import { themeVars, useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { Text } from './Text';

/**
 * Web uchun oddiy tasdiq dialogi.
 *
 * Faqat `lib/alert.ts` dagi `alert()` web'da chaqirilganda ko'rinadi.
 * Native'da hech qachon ochilmaydi (u yerda RN Alert ishlaydi).
 */
export function WebAlertHost() {
  const { colors, glass } = useTheme();
  const [request, setRequest] = useState<AlertRequest | null>(null);

  useEffect(() => subscribeAlert(setRequest), []);

  if (!request) return null;

  const close = () => setRequest(null);

  const press = (button: AlertButton) => {
    close();
    button.onPress?.();
  };

  const dismiss = () => {
    if (request.options?.cancelable === false) return;
    close();
    request.options?.onDismiss?.();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View style={[styles.overlay, { backgroundColor: colors.scrim }, themeVars(colors)]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel="Yopish"
        />
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.card, { backgroundColor: colors.surface, borderColor: glass.border }]}
        >
          <Text className="font-bold text-[17px] text-ink">{request.title}</Text>

          {request.message ? (
            <Text className="mt-[8px] text-[14px] leading-[20px] text-muted">
              {request.message}
            </Text>
          ) : null}

          <View className="mt-[16px]">
            {request.buttons.map((button, index) => {
              const destructive = button.style === 'destructive';
              const primary = button.style !== 'cancel' && !destructive;

              return (
                <Pressable
                  key={`${button.text ?? 'ok'}-${index}`}
                  onPress={() => press(button)}
                  accessibilityRole="button"
                  accessibilityLabel={button.text ?? 'OK'}
                  className="mt-[8px] min-h-[44px] items-center justify-center rounded-btn px-[16px]"
                  style={{
                    backgroundColor: primary
                      ? colors.brand
                      : destructive
                        ? colors.badSoft
                        : 'transparent',
                    borderWidth: 1,
                    borderColor: primary
                      ? colors.brand
                      : destructive
                        ? colors.badSoft
                        : glass.borderStrong,
                  }}
                >
                  <Text
                    className="text-center font-semibold text-[15px]"
                    style={{
                      color: primary ? colors.onBrand : destructive ? colors.bad : colors.ink,
                    }}
                  >
                    {button.text ?? 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 20,
  },
});
