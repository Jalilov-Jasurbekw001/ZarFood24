import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { passwordStrength } from '../../auth/validation';
import { useTheme } from '../../theme/ThemeContext';
import { Text } from '../Text';

/** Parol kuchi ko'rsatkichi: 3 segment + matnli yorliq (faqat rang emas). */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const score = passwordStrength(password);
  if (score === 0) return null;

  const meta =
    score === 1
      ? { key: 'auth.strength.weak', color: colors.bad }
      : score === 2
        ? { key: 'auth.strength.medium', color: colors.warning }
        : { key: 'auth.strength.strong', color: colors.good };
  const label = t(meta.key);

  return (
    <View className="mt-[8px]" accessibilityLabel={`${t('auth.passwordLabel')}: ${label}`}>
      <View className="flex-row gap-[6px]">
        {[1, 2, 3].map((step) => (
          <View
            key={step}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 999,
              backgroundColor: step <= score ? meta.color : colors.line,
            }}
          />
        ))}
      </View>
      <Text className="mt-[4px] text-[11px]" style={{ color: meta.color }}>
        {label}
      </Text>
    </View>
  );
}
