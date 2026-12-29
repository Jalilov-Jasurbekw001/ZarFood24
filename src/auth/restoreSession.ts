import type { AuthApi, AuthUser } from './types';

/** Saqlangan profil sessiya o'rnini bosmaydi: faqat refresh tasdiqlagan foydalanuvchi. */
export async function restoreVerifiedUser(
  api: Pick<AuthApi, 'refresh'>,
  remembered: AuthUser | null,
): Promise<AuthUser | null> {
  try {
    const session = await api.refresh(remembered);
    return session?.user ?? null;
  } catch {
    return null;
  }
}
