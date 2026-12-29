import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DEMO_OTP_CODE } from '../../api/demoAuth';
import { isDemoAuth } from '../../api/authApi';
import { useTheme } from '../../theme/ThemeContext';
import { Text } from '../Text';

/** Faqat demo rejimda: kod haqida eslatma. */
export function DemoNote() {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  if (!isDemoAuth) return null;

  return (
    <View
      className="mt-[14px] flex-row items-start rounded-btn px-[12px] py-[8px]"
      style={{
        backgroundColor: glass.bg,
        borderWidth: 1,
        borderColor: glass.border,
      }}
    >
      <Ionicons
        name="information-circle-outline"
        size={15}
        color={colors.muted}
        style={{ marginTop: 1 }}
      />
      <Text className="ml-[6px] flex-1 text-[11px] leading-[16px] text-muted">
        {t('auth.demoNote', { code: DEMO_OTP_CODE })}
      </Text>
    </View>
  );
}
