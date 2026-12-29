import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { GlassContainer } from '../components/GlassContainer';
import { formatSum } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useLocaleStore } from '../store/locale';
import { useOrdersStore } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Confirmation'>;
type Params = RouteProp<RootStackParamList, 'Confirmation'>;

export function ConfirmationScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<Nav>();
  const { orderId } = useRoute<Params>().params;
  const order = useOrdersStore((state) => state.orders.find((item) => item.id === orderId));

  if (!order) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-[24px]">
        <Text className="font-semibold text-[16px] text-ink">{t('confirmation.notFound')}</Text>
        <Button
          label={t('confirmation.backToMenu')}
          variant="ghost"
          size="lg"
          className="mt-[16px] px-[28px]"
          onPress={() => navigation.popToTop()}
        />
      </SafeAreaView>
    );
  }

  const payLabel =
    order.payMethod === 'cash'
      ? t('profile.payCash')
      : order.cardLast4
        ? `${t('profile.payCard')} \u2022\u2022\u2022\u2022 ${order.cardLast4}`
        : t('profile.payCard');

  return (
    <SafeAreaView className="flex-1">
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 32, paddingBottom: 24 }}
      >
        <View className="items-center">
          <View className="h-[88px] w-[88px] items-center justify-center rounded-pill bg-good-soft">
            <Ionicons name="checkmark" size={44} color={colors.good} />
          </View>
          <Text className="mt-[16px] font-bold text-[26px] text-center text-ink">
            {t('confirmation.title')}
          </Text>
          <Text numberOfLines={1} className="mt-[6px] text-[13px] text-muted">
            {t('confirmation.orderNumber', { id: order.id })}
          </Text>
        </View>

        <GlassContainer flat padding={16} radius={RADIUS.md} className="mt-[24px]">
          <View className="flex-row items-start justify-between">
            <Text className="mr-[12px] text-[13px] text-muted">{t('confirmation.address')}</Text>
            <Text
              numberOfLines={2}
              ellipsizeMode="tail"
              className="flex-1 text-right text-[13px] font-medium text-ink"
            >
              {order.address}
            </Text>
          </View>
          <View className="mt-[10px] flex-row items-center justify-between">
            <Text className="text-[13px] text-muted">{t('confirmation.payMethod')}</Text>
            <Text numberOfLines={1} className="ml-[12px] flex-1 text-right text-[13px] font-medium text-ink">
              {payLabel}
            </Text>
          </View>
          <View className="mt-[10px] flex-row items-center justify-between">
            <Text className="text-[13px] text-muted">{t('common.total')}</Text>
            <Text className="font-bold text-[15px] text-ink">
              {formatSum(order.total, locale)}
            </Text>
          </View>
        </GlassContainer>

        <Button
          label={t('confirmation.track')}
          size="lg"
          className="mt-[24px]"
          onPress={() => navigation.replace('Tracking', { orderId: order.id })}
        />
        <Button
          label={t('confirmation.backToMenu')}
          variant="ghost"
          size="lg"
          className="mt-[8px]"
          onPress={() => navigation.popToTop()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
