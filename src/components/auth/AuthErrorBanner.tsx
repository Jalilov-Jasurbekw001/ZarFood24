import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { useTheme } from '../../theme/ThemeContext';
import { Text } from '../Text';

type Props = {
  message: string | null;
  testID?: string;
};

/** Forma darajasidagi xato (masalan "Telefon raqami yoki parol noto'g'ri"). */
export function AuthErrorBanner({ message, testID }: Props) {
  const { colors } = useTheme();
  if (!message) return null;

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      className="mb-[12px] flex-row items-start rounded-btn px-[12px] py-[10px]"
      style={{ backgroundColor: colors.badSoft, borderWidth: 1, borderColor: colors.bad }}
    >
      <Ionicons name="alert-circle" size={18} color={colors.bad} style={{ marginTop: 1 }} />
      <Text className="ml-[8px] flex-1 text-[13px] leading-[18px] text-bad">{message}</Text>
    </View>
  );
}
