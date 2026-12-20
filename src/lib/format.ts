import i18n from '../i18n';
import type { Locale } from '../store/locale';

function groupDigits(value: number): string {
  const rounded = Math.abs(Math.round(value)).toString();
  // NBSP: "25 000 so'm" tor joyda "so'm" bilan ajralib ketmasin.
  return rounded.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

const pad = (value: number): string => `${value}`.padStart(2, '0');

/** 57000 -> "57 000 so'm" / "57 000 сум" */
export function formatSum(value: number, locale: Locale = 'uz'): string {
  const sign = value < 0 ? '-' : '';
  const suffix = i18n.t('moneySuffix', { lng: locale });
  return `${sign}${groupDigits(value)}\u00A0${suffix}`;
}

/** 2140 -> "2 140" (valyutasiz, tor joylarda) */
export function formatNumber(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}${groupDigits(value)}`;
}

/** 25, 35 -> "25–35 daqiqa" / "25–35 минут" */
export function formatEta(min: number, max: number, locale: Locale = 'uz'): string {
  return i18n.t('status.etaRange', { min, max, lng: locale });
}

/** Bugun bo'lsa "Bugun, 19:42", aks holda "12 dek, 19:42" (tarjima bilan). */
export function formatDate(timestamp: number, locale: Locale = 'uz'): string {
  const date = new Date(timestamp);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const today = new Date();
  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  if (sameDay) return `${i18n.t('date.today', { lng: locale })}, ${time}`;

  const months = i18n.t('date.monthsShort', {
    returnObjects: true,
    lng: locale,
  }) as unknown as string[];
  return `${date.getDate()} ${months[date.getMonth()]}, ${time}`;
}
