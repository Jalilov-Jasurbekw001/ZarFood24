import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import type { OpenState } from '../utils/hours';
import { nextOpenLabel } from './OpeningHours';

type Props = {
  state: OpenState;
  /** Qo'shimcha izoh (masalan «Savat saqlanib turadi»). */
  hint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Restoran yopiq bo'lganda ko'rsatiladigan ogohlantirish kartasi:
 * sabab (hozir yopiq) + qachon ochilishi (+ ixtiyoriy izoh).
 */
export function ClosedNotice({ state, hint, style }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();

  return (
    <View
      accessibilityRole="alert"
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: RADIUS.md,
          borderWidth: 1,
          borderColor: glass.border,
          backgroundColor: colors.warningSoft,
          paddingHorizontal: 12,
          paddingVertical: 10,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: glass.bg,
        }}
      >
        <Ionicons name="time-outline" size={18} color={colors.warning} />
      </View>
      <View className="ml-[10px] flex-1">
        <Text className="font-semibold text-[13px]" style={{ color: colors.warning }}>
          {t('hours.closedTitle')}
        </Text>
        <Text className="mt-[1px] text-[12px] font-medium text-ink">
          {nextOpenLabel(state)}
        </Text>
        {hint ? (
          <Text className="mt-[2px] text-[11.5px] leading-[15px] text-muted">{hint}</Text>
        ) : null}
      </View>
    </View>
  );
}
