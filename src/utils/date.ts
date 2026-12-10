import i18n from '../i18n';
import type { Locale } from '../store/locale';

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Bugun / Kecha / 12 dekabr (locale bo'yicha). */
export function dayLabel(timestamp: number, locale: Locale = 'uz'): string {
  const today = startOfDay(Date.now());
  const day = startOfDay(timestamp);
  const diffDays = Math.round((today - day) / 86400000);
  if (diffDays === 0) return i18n.t('date.today', { lng: locale });
  if (diffDays === 1) return i18n.t('date.yesterday', { lng: locale });
  const months = i18n.t('date.monthsFull', {
    returnObjects: true,
    lng: locale,
  }) as unknown as string[];
  const date = new Date(timestamp);
  return `${date.getDate()} ${months[date.getMonth()]}`;
}
