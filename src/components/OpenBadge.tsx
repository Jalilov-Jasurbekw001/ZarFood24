import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useNow } from '../lib/useNow';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { getOpenState, type OpenState, type Schedule } from '../utils/hours';

/** Rasm ustidagi pill uchun yorqinroq nuqta ranglari (o'qilishi oson). */
const ON_PHOTO_OPEN = '#4ADE80';
const ON_PHOTO_CLOSED = '#F87171';

/** Restoran ochiq/yopiq holati — har daqiqada yangilanadi. */
export function useOpenState(schedule: Schedule): OpenState {
  const now = useNow(60000);
  return useMemo(() => getOpenState(schedule, new Date(now)), [schedule, now]);
}

type Props = {
  open: boolean;
  /** 'soft' — karta ichida; 'onPhoto' — rasm ustidagi qorong'i pill. */
  tone?: 'soft' | 'onPhoto';
  size?: 'sm' | 'md';
};

/** «Ochiq» / «Yopiq» holati: nuqta + matn. */
export function OpenBadge({ open, tone = 'soft', size = 'md' }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const onPhoto = tone === 'onPhoto';
  const dotSize = size === 'sm' ? 6 : 7;
  const textColor = onPhoto ? colors.white : open ? colors.good : colors.muted;
  const dotColor = onPhoto
    ? open
      ? ON_PHOTO_OPEN
      : ON_PHOTO_CLOSED
    : open
      ? colors.good
      : colors.muted;

  return (
    <View
      style={[
        styles.pill,
        size === 'sm' ? styles.pillSm : styles.pillMd,
        {
          backgroundColor: onPhoto
            ? 'rgba(4,8,16,0.55)'
            : open
              ? colors.goodSoft
              : colors.sunken,
        },
      ]}
    >
      <View
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: dotSize / 2,
          backgroundColor: dotColor,
        }}
      />
      <Text
        numberOfLines={1}
        className={`ml-[5px] font-semibold ${size === 'sm' ? 'text-[10.5px]' : 'text-[12px]'}`}
        style={{ color: textColor }}
      >
        {t(open ? 'hours.open' : 'hours.closed')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: RADIUS.pill,
  },
  pillSm: { height: 21, paddingHorizontal: 7 },
  pillMd: { height: 25, paddingHorizontal: 9 },
});
