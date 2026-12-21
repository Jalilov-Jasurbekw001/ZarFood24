import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';
import { Text } from '../Text';

type Props = {
  /** Faqat demo rejimda: ekranda ko'rsatiladigan kod. */
  devCode?: string;
  /** Qayta yuborishgacha qolgan soniya (0 — tugma ko'rinadi). */
  resendSeconds: number;
  onResend: () => void;
  resendDisabled: boolean;
  resendTestID?: string;
};

/** OTP maydoni ostidagi demo kod va qayta yuborish qatori. */
export function OtpHelper({
  devCode,
  resendSeconds,
  onResend,
  resendDisabled,
  resendTestID,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <>
      {devCode ? (
        <Text className="mt-[8px] text-[12px] text-muted">
          {t('auth.otpDemoCode', { code: devCode })}
        </Text>
      ) : null}
      <View className="mt-[8px] flex-row items-center">
        {resendSeconds > 0 ? (
          <Text className="text-[12px] text-muted">
            {t('auth.otpResendIn', { seconds: resendSeconds })}
          </Text>
        ) : (
          <Pressable
            testID={resendTestID}
            onPress={onResend}
            disabled={resendDisabled}
            accessibilityRole="button"
            accessibilityLabel={t('auth.otpResend')}
            accessibilityState={{ disabled: resendDisabled }}
            hitSlop={8}
          >
            <Text
              className="text-[12px] font-semibold"
              style={{ color: resendDisabled ? colors.muted : colors.brandInk }}
            >
              {t('auth.otpResend')}
            </Text>
          </Pressable>
        )}
      </View>
    </>
  );
}
