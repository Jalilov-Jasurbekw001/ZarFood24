/**
 * Telefon raqami bilan ishlash — sof funksiyalar (React Native import qilmaydi,
 * shuning uchun unit testlarda to'g'ridan-to'g'ri ishlatiladi).
 */

/** Telefon maydonidagi 9 xonali raqamlar soni. */
export function phoneDigitCount(phone: string): number {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('998') ? digits.length - 3 : digits.length;
}

/** "+998 90 123 45 67" ko'rinishida formatlaydi. */
export function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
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
  const digits = raw.replace(/\D/g, '');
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
