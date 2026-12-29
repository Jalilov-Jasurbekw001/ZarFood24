/**
 * Telefon raqami bilan ishlash — sof funksiyalar (React Native import qilmaydi,
 * shuning uchun unit testlarda to'g'ridan-to'g'ri ishlatiladi).
 */

/**
 * UI'dagi +998 prefiksi va 9 xonali mahalliy raqamni ajratish.
 * 998 bilan boshlanadigan mahalliy raqam (masalan 99 812 34 56) ham haqiqiy.
 */
function localPhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const hasCountryPrefix =
    raw.trimStart().startsWith('+998') ||
    (digits.startsWith('998') && digits.length > 9);
  return hasCountryPrefix ? digits.slice(3) : digits;
}

/** Telefon maydonidagi 9 xonali raqamlar soni. */
export function phoneDigitCount(phone: string): number {
  return localPhoneDigits(phone).length;
}

/** "+998 90 123 45 67" ko'rinishida formatlaydi. */
export function formatPhoneInput(raw: string): string {
  const digits = localPhoneDigits(raw).slice(0, 9);
  if (digits.length === 0) return '+998 ';
  const parts = [
    digits.slice(0, 2),
    digits.slice(2, 5),
    digits.slice(5, 7),
    digits.slice(7, 9),
  ].filter((part) => part.length > 0);
  return `+998 ${parts.join(' ')}`;
}

/**
 * Raqamni E.164 ko'rinishiga keltiradi: "+998901234567".
 * 9 xonali mahalliy yoki 12 xonali (+998 bilan) raqam qabul qilinadi.
 * Noto'g'ri bo'lsa `null`.
 */
export function normalizePhone(raw: string): string | null {
  const value = raw.trim();
  // Faqat raqam va telefon uchun formatlash belgilari; harf, boshqa
  // mamlakatning + prefiksi va noto'g'ri joylashgan + rad qilinadi.
  if (!/^\+?[0-9() \t-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  if (value.startsWith('+') && !(digits.length === 12 && digits.startsWith('998'))) {
    return null;
  }
  let local = '';
  if (digits.length === 12 && digits.startsWith('998')) {
    local = digits.slice(3);
  } else if (digits.length === 9) {
    local = digits;
  } else {
    return null;
  }
  return /^\d{9}$/.test(local) ? `+998${local}` : null;
}
