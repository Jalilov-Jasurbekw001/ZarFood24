import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

import i18n from '../i18n';
import { light } from '../lib/haptics';
import { useTheme } from '../theme/ThemeContext';
import {
  WEEKDAY_ORDER,
  formatMinutes,
  formatRange,
  isAllDay,
  type DayHours,
  type OpenState,
  type Schedule,
} from '../utils/hours';
import { OpenBadge } from './OpenBadge';

/** Kun jadvali matni: "08:00 – 22:00", "Kuniga 24 soat" yoki "Dam olish". */
export function dayHoursLabel(hours: DayHours | null): string {
  if (!hours) return i18n.t('hours.dayOff');
  if (isAllDay(hours)) return i18n.t('hours.allDay');
  return formatRange(hours);
}

/**
 * Qisqa holat matni: ochiq bo'lsa bugungi vaqt ("08:00 – 22:00"),
 * yopiq bo'lsa keyingi ochilish ("Ertaga 10:00 da ochiladi").
 * `compact` — tor kartalar uchun qisqaroq shakl.
 */
export function openHoursLabel(state: OpenState, compact = false): string {
  if (state.allDay) return i18n.t(compact ? 'hours.allDayShort' : 'hours.allDay');
  if (state.open) {
    if (state.today) return formatRange(state.today);
    if (state.closesAt != null) {
      return i18n.t('hours.closesAt', { time: formatMinutes(state.closesAt) });
    }
    return i18n.t('hours.open');
  }
  return nextOpenLabel(state, compact);
}

/** Yopiq restoran qachon ochiladi. */
export function nextOpenLabel(state: OpenState, compact = false): string {
  const next = state.nextOpen;
  if (!next) return i18n.t('hours.closed');
  const time = formatMinutes(next.at);
  if (next.dayOffset === 0) return i18n.t('hours.opensToday', { time });
  if (next.dayOffset === 1) {
    return i18n.t(compact ? 'hours.opensTomorrowShort' : 'hours.opensTomorrow', { time });
  }
  const days = i18n.t('hours.daysShort', { returnObjects: true }) as unknown as string[];
  return i18n.t(compact ? 'hours.opensDayShort' : 'hours.opensDay', {
    day: days[next.weekday],
    time,
  });
}

type Props = {
  schedule: Schedule;
  state: OpenState;
};

/**
 * Restoran sahifasidagi «Ish vaqti» bloki: holat, bugungi vaqt va
 * bosilganda ochiladigan haftalik jadval (bugungi kun belgilanadi).
 */
export function OpeningHours({ schedule, state }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const daysFull = i18n.t('hours.daysFull', { returnObjects: true }) as unknown as string[];

  const summary = state.open
    ? openHoursLabel(state)
    : state.today
      ? formatRange(state.today)
      : t('hours.closedToday');
  const caption = state.open ? t('hours.weekToggle') : nextOpenLabel(state);

  return (
    <View
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: glass.border,
      }}
    >
      <Pressable
        onPress={() => {
          light();
          setExpanded((value) => !value);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        hitSlop={4}
        className="flex-row items-center"
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      >
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: glass.accentBg,
            borderWidth: 1,
            borderColor: glass.accentBorder,
          }}
        >
          <Ionicons name="time-outline" size={19} color={colors.brandInk} />
        </View>

        <View className="ml-[10px] flex-1">
          <View className="flex-row items-center">
            <OpenBadge open={state.open} size="sm" />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="ml-[6px] flex-1 text-[12px]"
              style={{ color: colors.muted }}
            >
              {summary}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="mt-[3px] text-[12.5px] font-medium"
            style={{ color: state.open ? colors.muted : colors.brandInk }}
          >
            {caption}
          </Text>
        </View>

        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={17}
          color={colors.muted}
          style={{ marginLeft: 6 }}
        />
      </Pressable>

      {expanded ? (
        <View className="mt-[10px]" style={{ gap: 7 }}>
          {WEEKDAY_ORDER.map((day) => {
            const isToday = day === state.weekday;
            const hours = schedule[day];
            return (
              <View key={day} className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      marginRight: 7,
                      backgroundColor: isToday ? colors.brand : 'transparent',
                    }}
                  />
                  <Text
                    className={`text-[13px] ${isToday ? 'font-semibold text-ink' : 'text-muted'}`}
                  >
                    {daysFull[day]}
                  </Text>
                </View>
                <Text
                  className={`text-[13px] ${hours ? (isToday ? 'font-semibold text-ink' : 'text-ink') : 'text-muted'}`}
                >
                  {dayHoursLabel(hours)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
