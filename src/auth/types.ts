/** Auth moduli uchun umumiy turlar. */

export type AuthUser = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
};

/**
 * Server qaytaradigan sessiya. `accessToken` faqat xotirada saqlanadi
 * (qisqa muddatli, 15 daqiqa). Refresh token javob tanasida kelmaydi:
 * u httpOnly cookie sifatida server o'rnatadi va JS unga tegmaydi.
 */
export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  expiresIn: number;
};

export type IdentifierKind = 'phone' | 'email';
export type LoginMethod = 'password' | 'otp';

export type LoginInput = {
  identifier: string;
  password: string;
  remember: boolean;
};

export type VerifyOtpInput = {
  identifier: string;
  code: string;
  remember: boolean;
};

export type ResetPasswordInput = {
  identifier: string;
  code: string;
  password: string;
};

export type OtpRequestResult = {
  /** Kodning amal qilish muddati (soniya). */
  expiresInSec: number;
  /** Qayta yuborishgacha kutish vaqti (soniya). */
  retryAfterSec: number;
  /** Faqat demo rejimda: ekranda ko'rsatiladigan kod. */
  devCode?: string;
};

export type AuthApiMode = 'demo' | 'live';

/**
 * Auth transport interfeysi. `live` — haqiqiy server (EXPO_PUBLIC_API_URL),
 * `demo` — server yo'q paytdagi xavfsiz simulyatsiya (tokenlar xotirada).
 */
export interface AuthApi {
  readonly mode: AuthApiMode;
  login(input: LoginInput): Promise<AuthSession>;
  requestOtp(identifier: string): Promise<OtpRequestResult>;
  verifyOtp(input: VerifyOtpInput): Promise<AuthSession>;
  requestPasswordReset(identifier: string): Promise<OtpRequestResult>;
  resetPassword(input: ResetPasswordInput): Promise<void>;
  refresh(rememberedUser?: AuthUser | null): Promise<AuthSession | null>;
  logout(): Promise<void>;
}
