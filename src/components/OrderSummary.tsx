import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from './Text';

import { formatSum } from '../lib/format';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { GlassCard } from './GlassContainer';

type Props = {
  itemsTotal: number;
  deliveryFee: number;
  total: number;
  compact?: boolean;
  /** `false` — jami qator ko'rsatilmaydi (pastdagi fixed panelda takrorlanmasligi uchun). */
  showTotal?: boolean;
};

export function OrderSummary({
  itemsTotal,
  deliveryFee,
  total,
  compact = false,
  showTotal = true,
}: Props) {
  const { t } = useTranslation();
  const { glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const labelSize = compact ? 'text-[13px]' : 'text-[14px]';
  const valueSize = compact ? 'text-[13px]' : 'text-[14px]';

  return (
    <GlassCard padding={16}>
      <View className="flex-row items-center justify-between">
        <Text className={`${labelSize} text-muted`}>{t('cart.items')}</Text>
        <Text className={`${valueSize} font-medium text-ink`}>
          {formatSum(itemsTotal, locale)}
        </Text>
      </View>

      <View className="mt-[8px] flex-row items-center justify-between">
        <Text className={`${labelSize} text-muted`}>{t('cart.delivery')}</Text>
        {deliveryFee === 0 ? (
          <Text className={`${valueSize} font-medium text-good`}>{t('cart.free')}</Text>
        ) : (
          <Text className={`${valueSize} font-medium text-ink`}>
            {formatSum(deliveryFee, locale)}
          </Text>
        )}
      </View>

      {showTotal ? (
        <>
          <View className="my-[16px] h-[1px]" style={{ backgroundColor: glass.border }} />

          <View className="flex-row items-center justify-between">
            <Text className="font-bold text-[16px] text-ink">{t('common.total')}</Text>
            <Text className="font-bold text-[16px] text-ink">{formatSum(total, locale)}</Text>
          </View>
        </>
      ) : null}
    </GlassCard>
  );
}
