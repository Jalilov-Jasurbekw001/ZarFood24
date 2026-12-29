/**
 * Restoran ish vaqti (haftalik jadval) bilan ishlash.
 *
 * Vaqtlar "HH:MM" ko'rinishida. `close` `open` dan kichik yoki teng bo'lsa,
 * smena keyingi kunga o'tadi (masalan 10:00–02:00). "00:00"–"24:00" — kecha-kunduz.
 */

/** Hafta kuni: 0 — yakshanba (Date#getDay bilan bir xil). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DayHours = { open: string; close: string };

/** Hafta kuni bo'yicha jadval; `null` — dam olish kuni. */
export type Schedule = Record<Weekday, DayHours | null>;

/** Hafta jadvalini dushanbadan yakshanbagacha ko'rsatish tartibi. */
export const WEEKDAY_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export const MINUTES_PER_DAY = 1440;

export type NextOpen = {
  /** Bugundan boshlab kunlar soni: 0 — bugun, 1 — ertaga, ... */
  dayOffset: number;
  /** Ochilish vaqti (daqiqa, 0..1439). */
  at: number;
  /** Hafta kuni (0 — yakshanba). */
  weekday: Weekday;
};

export type OpenState = {
  /** Hozir ochiqmi. */
  open: boolean;
  /** Bugungi hafta kuni. */
  weekday: Weekday;
  /** Bugungi jadval (`null` — dam olish kuni). */
  today: DayHours | null;
  /** Hozirgi smena tugash vaqti; 1440 dan katta bo'lsa — keyingi kuni. */
  closesAt: number | null;
  /** Kecha-kunduz ochiq (00:00–24:00). */
  allDay: boolean;
  /** Yopiq bo'lsa — keyingi ochilish. */
  nextOpen: NextOpen | null;
};

/** "HH:MM" -> daqiqa. Noto'g'ri qiymatda `null`. "24:00" = 1440. */
export function parseMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (minutes > 59) return null;
  if (hours === 24 && minutes === 0) return MINUTES_PER_DAY;
  if (hours > 23) return null;
  return hours * 60 + minutes;
}

/** Daqiqa -> "HH:MM" (kun ichida; 1440 -> "24:00", undan kattasi kun boshiga qaytadi). */
export function formatMinutes(total: number): string {
  const value =
    total === MINUTES_PER_DAY
      ? total
      : ((total % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${`${hours}`.padStart(2, '0')}:${`${minutes}`.padStart(2, '0')}`;
}

/** "08:00 – 22:00". NBSP: vaqt ichida satr bo'linmasin. */
export function formatRange(hours: DayHours): string {
  return `${hours.open}\u00A0–\u00A0${hours.close}`;
}

/** Smena chegaralari (daqiqa). Tugash ochilishdan katta bo'lmasa — keyingi kun. */
function toInterval(hours: DayHours): { start: number; end: number } | null {
  const start = parseMinutes(hours.open);
  const rawEnd = parseMinutes(hours.close);
  if (start == null || rawEnd == null || start >= MINUTES_PER_DAY) return null;
  const end = rawEnd <= start ? rawEnd + MINUTES_PER_DAY : rawEnd;
  return { start, end };
}

export function isAllDay(hours: DayHours | null): boolean {
  if (!hours) return false;
  const interval = toInterval(hours);
  return interval != null && interval.start === 0 && interval.end >= MINUTES_PER_DAY;
}

/** Hozirgi vaqtga ko'ra restoran ochiqmi, smena qachon tugaydi, keyingi ochilish qachon. */
export function getOpenState(schedule: Schedule, now: Date = new Date()): OpenState {
  // ZarFood24 restoranlarining ish vaqti O'zbekiston vaqti (UTC+05:00).
  // Telefon boshqa vaqt mintaqasida bo'lsa ham jadval o'zgarmasligi kerak.
  const local = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const weekday = local.getUTCDay() as Weekday;
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  const today = schedule[weekday] ?? null;

  let closesAt: number | null = null;
  if (today) {
    const interval = toInterval(today);
    if (interval && minutes >= interval.start && minutes < interval.end) {
      closesAt = interval.end;
    }
  }

  // Kechagi tunga cho'zilgan smena (masalan 10:00–02:00) bugun ertalab ham davom etadi.
  if (closesAt == null) {
    const previousDay = ((weekday + 6) % 7) as Weekday;
    const previous = schedule[previousDay];
    const interval = previous ? toInterval(previous) : null;
    if (interval && interval.end > MINUTES_PER_DAY) {
      const spillEnd = interval.end - MINUTES_PER_DAY;
      if (minutes < spillEnd) closesAt = spillEnd;
    }
  }

  const open = closesAt != null;
  const allDay = open && isAllDay(today);

  let nextOpen: NextOpen | null = null;
  if (!open) {
    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const day = ((weekday + dayOffset) % 7) as Weekday;
      const hours = schedule[day];
      if (!hours) continue;
      const interval = toInterval(hours);
      if (!interval) continue;
      // Bugungi ochilish vaqti allaqachon o'tgan bo'lsa — keyingi kunga qaraymiz.
      if (dayOffset === 0 && minutes >= interval.start) continue;
      nextOpen = { dayOffset, at: interval.start, weekday: day };
      break;
    }
  }

  return { open, weekday, today, closesAt, allDay, nextOpen };
}
