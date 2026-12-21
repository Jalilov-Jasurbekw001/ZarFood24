import { z } from 'zod';

import { normalizePhone } from '../lib/phone';

/**
 * Forma validatsiyasi (zod). Xato matnlari emas, i18n kalitlari qaytadi —
 * ekran ularni joriy tilga tarjima qiladi. Shu bilan validatsiya tildan
 * mustaqil va test qilish oson bo'ladi.
 *
 * Kirish faqat telefon raqami orqali: identifier maydoni O'zbekiston
 * (+998) 9 xonali raqamini talab qiladi.
 */

export type FieldErrors = Record<string, string>;

/** Validatsiyadan o'tgan identifikatorni yagona ko'rinishga keltiradi. */
export function normalizeIdentifier(value: string): string {
  const trimmed = value.trim();
  return normalizePhone(trimmed) ?? trimmed;
}

export const identifierSchema = z
  .string()
  .trim()
  .min(1, 'auth.errors.identifierRequired')
  .superRefine((value, ctx) => {
    if (!normalizePhone(value)) {
      ctx.addIssue({ code: 'custom', message: 'auth.errors.invalidPhone' });
    }
  });

export const passwordSchema = z
  .string()
  .min(1, 'auth.errors.passwordRequired')
  .min(8, 'auth.errors.passwordShort')
  .max(128, 'auth.errors.passwordLong')
  .regex(/[A-Za-z]/, 'auth.errors.passwordWeak')
  .regex(/\d/, 'auth.errors.passwordWeak');

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'auth.errors.otpInvalid');

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: passwordSchema,
  remember: z.boolean(),
});

export const identifierFormSchema = z.object({
  identifier: identifierSchema,
});

export const otpFormSchema = z.object({
  code: otpSchema,
  remember: z.boolean(),
});

export const resetPasswordFormSchema = z
  .object({
    code: otpSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'auth.errors.passwordMismatch',
  });

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

/** Schema bo'yicha tekshiradi va maydon -> birinchi xato kalitini qaytaradi. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  values: unknown,
): ParseResult<z.infer<S>> {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return { ok: false, errors };
}

/** 0 — bo'sh, 1 — zaif, 2 — o'rtacha, 3 — kuchli. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score += 1;
  return score as 0 | 1 | 2 | 3;
}

/** "+998901234567" -> "+998 90 *** 45 67". */
export function maskIdentifier(identifier: string): string {
  const normalized = normalizePhone(identifier);
  if (!normalized) return identifier.trim();
  const digits = normalized.slice(4);
  return `+998 ${digits.slice(0, 2)} *** ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
}
