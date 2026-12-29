import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';

type Props = {
  visible: boolean;
  onToggle: () => void;
  testID?: string;
};

/** Parolni ko'rsatish/yashirish ko'z tugmasi (AuthTextField `rightSlot` uchun). */
export function PasswordVisibilityButton({ visible, onToggle, testID }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Pressable
      testID={testID}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={visible ? t('auth.hidePassword') : t('auth.showPassword')}
      hitSlop={10}
      style={styles.button}
    >
      <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
