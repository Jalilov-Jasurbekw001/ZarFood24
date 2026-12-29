import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon, title, text, actionLabel, onAction }: Props) {
  const { colors } = useTheme();
  return (
    <View className="items-center px-[16px] py-[32px]">
      <View className="h-[72px] w-[72px] items-center justify-center rounded-card bg-brand-soft">
        <Ionicons name={icon} size={30} color={colors.brandInk} />
      </View>
      <Text className="mt-[14px] text-center font-bold text-[19px] text-ink">{title}</Text>
      {text ? (
        <Text className="mt-[6px] text-center text-[13px] leading-[18px] text-muted">{text}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          variant="ghost"
          size="lg"
          className="mt-[16px] px-[28px]"
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
