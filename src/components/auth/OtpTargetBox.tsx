import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { maskIdentifier } from '../../auth/validation';
import { useTheme } from '../../theme/ThemeContext';
import { Text } from '../Text';

type Props = {
  /** Kod yuborilgan telefon raqami. */
  target: string;
  /** Raqamni o'zgartirish uchun. */
  onChange: () => void;
  changeTestID?: string;
};

/** "Kod yuborildi: +998 90 *** 45 67" qatori va "O'zgartirish" havolasi. */
export function OtpTargetBox({ target, onChange, changeTestID }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      className="mb-[12px] flex-row items-center justify-between rounded-btn px-[12px] py-[10px]"
      style={{
        backgroundColor: colors.sunken,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <View className="flex-1 flex-row items-center">
        <Ionicons name="phone-portrait-outline" size={16} color={colors.muted} />
        <Text className="ml-[8px] flex-1 text-[13px] leading-[18px] text-ink">
          {t('auth.otpSent', { target: maskIdentifier(target) })}
        </Text>
      </View>
      <Pressable
        testID={changeTestID}
        onPress={onChange}
        accessibilityRole="button"
        accessibilityLabel={t('auth.otpChange')}
        hitSlop={8}
      >
        <Text className="ml-[8px] text-[13px] font-semibold" style={{ color: colors.brandInk }}>
          {t('auth.otpChange')}
        </Text>
      </Pressable>
    </View>
  );
}
