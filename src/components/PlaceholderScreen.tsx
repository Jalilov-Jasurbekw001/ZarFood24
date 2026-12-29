import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from './Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RADIUS } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { GlassContainer } from './GlassContainer';

type Props = { title: string };

export function PlaceholderScreen({ title }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView edges={['top']} className="flex-1 px-[16px]">
      <View className="pt-[16px]">
        <Text className="font-bold text-[22px] text-ink">{title}</Text>
      </View>
      <View className="flex-1 justify-center pb-[48px]">
        <GlassContainer flat padding={24} radius={RADIUS.md}>
          <View className="items-center">
            <View className="h-[56px] w-[56px] items-center justify-center rounded-pill bg-sunken">
              <Ionicons name="time-outline" size={26} color={colors.muted} />
            </View>
            <Text className="mt-[8px] text-[14px] text-muted">{t('common.soon')}</Text>
          </View>
        </GlassContainer>
      </View>
    </SafeAreaView>
  );
}
