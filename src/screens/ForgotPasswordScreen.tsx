import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { describeAuthError, formatRetryAfter, toAuthError } from '../auth/errors';
import type { IdentifierKind } from '../auth/types';
import {
  identifierFormSchema,
  maskIdentifier,
  parseForm,
  resetPasswordFormSchema,
  type FieldErrors,
} from '../auth/validation';
import { AuthErrorBanner } from '../components/auth/AuthErrorBanner';
import { AuthTextField } from '../components/auth/AuthTextField';
import { OtpInput } from '../components/auth/OtpInput';
import { PasswordStrength } from '../components/auth/PasswordStrength';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { error as errorHaptic, light, success as successHaptic } from '../lib/haptics';
import { formatPhoneInput, normalizePhone } from '../lib/phone';
import type { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

type Step = 'request' | 'reset' | 'done';
type Busy = 'idle' | 'sending' | 'resending' | 'submitting';

/**
 * "Parolni unutdingizmi?" oqimi:
 * 1) telefon yoki email -> tasdiqlash kodi yuboriladi;
 * 2) kod + yangi parol -> parol yangilanadi, eski sessiyalar yopiladi;
 * 3) muvaffaqiyat -> Kirish ekraniga qaytish.
 */
export function ForgotPasswordScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const insets = useSafeAreaInsets();

  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const resetPassword = useAuthStore((state) => state.resetPassword);

  const initialRaw = route.params?.identifier?.trim() ?? '';
  const initialKind: IdentifierKind = initialRaw.includes('@') ? 'email' : 'phone';
  const initialIdentifier =
    initialKind === 'phone' && normalizePhone(initialRaw)
      ? formatPhoneInput(initialRaw)
      : initialRaw;

  const [step, setStep] = useState<Step>('request');
  const [kind, setKind] = useState<IdentifierKind>(initialKind);
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [devCode, setDevCode] = useState<string | undefined>(undefined);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [errorInfo, setErrorInfo] = useState<ReturnType<typeof describeAuthError> | null>(null);
  const [busy, setBusy] = useState<Busy>('idle');

  const identifierRef = useRef<ComponentRef<typeof TextInput>>(null);
  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

  const resendSeconds = resendAt ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  const lockedSeconds = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;

  useEffect(() => {
    if (!resendAt && !lockedUntil) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (resendAt && current >= resendAt) setResendAt(null);
      if (lockedUntil && current >= lockedUntil) {
        setLockedUntil(null);
        setErrorInfo(null);
      }
    }, 500);
    return () => clearInterval(id);
  }, [resendAt, lockedUntil]);

  useEffect(() => {
    if (step !== 'reset') return;
    const id = setTimeout(() => codeRef.current?.focus(), 80);
    return () => clearTimeout(id);
  }, [step]);

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleIdentifierChange = (text: string) => {
    if (kind === 'phone') {
      const digits = text.replace(/\D/g, '');
      setIdentifier(digits.length === 0 ? '' : formatPhoneInput(text));
    } else {
      setIdentifier(text.replace(/\s/g, ''));
    }
    clearFieldError('identifier');
  };

  const changeKind = (next: IdentifierKind) => {
    if (next === kind) return;
    setKind(next);
    setIdentifier('');
    clearFieldError('identifier');
  };

  const handleError = (err: unknown) => {
    const authErr = toAuthError(err);
    errorHaptic();
    const current = Date.now();
    setNow(current);
    if (authErr.code === 'ACCOUNT_LOCKED') {
      setLockedUntil(current + (authErr.retryAfterSec ?? 900) * 1000);
    }
    if (authErr.code === 'TOO_MANY_REQUESTS' && authErr.retryAfterSec) {
      setResendAt(current + authErr.retryAfterSec * 1000);
    }
    setErrorInfo(describeAuthError(authErr));
  };

  const requestCode = async (isResend: boolean) => {
    if (busy !== 'idle') return;
    setErrorInfo(null);
    if (!isResend) {
      const parsed = parseForm(identifierFormSchema, { identifier });
      if (!parsed.ok) {
        setErrors(parsed.errors);
        errorHaptic();
        return;
      }
      setErrors({});
    }
    const currentTarget = isResend ? target : identifier;
    setBusy(isResend ? 'resending' : 'sending');
    try {
      const result = await requestPasswordReset(currentTarget);
      const current = Date.now();
      setNow(current);
      setTarget(isResend ? target : currentTarget);
      setDevCode(result.devCode);
      setResendAt(current + (result.retryAfterSec || 60) * 1000);
      setStep('reset');
      setCode('');
      setPassword('');
      setConfirm('');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy('idle');
    }
  };

  const submitReset = async () => {
    if (busy !== 'idle') return;
    setErrorInfo(null);
    const parsed = parseForm(resetPasswordFormSchema, { code, password, confirm });
    if (!parsed.ok) {
      setErrors(parsed.errors);
      errorHaptic();
      return;
    }
    setErrors({});
    setBusy('submitting');
    try {
      await resetPassword({
        identifier: target,
        code: parsed.data.code,
        password: parsed.data.password,
      });
      successHaptic();
      setStep('done');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy('idle');
    }
  };

  const goBack = () => {
    light();
    if (step === 'reset') {
      setStep('request');
      setErrors({});
      setErrorInfo(null);
      setResendAt(null);
      setDevCode(undefined);
      return;
    }
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Login');
  };

  const bannerMessage =
    lockedSeconds > 0
      ? t('auth.errors.locked', { time: formatRetryAfter(lockedSeconds) })
      : errorInfo
        ? errorInfo.params
          ? t(errorInfo.key, errorInfo.params)
          : t(errorInfo.key)
        : null;

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 20,
          justifyContent: 'center',
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View className="w-full self-center" style={styles.content}>
          <View className="mb-[18px] flex-row items-center">
            <Pressable
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel={t('auth.back')}
              hitSlop={8}
              style={[styles.iconButton, { backgroundColor: glass.bg, borderColor: glass.border }]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.ink} />
            </Pressable>
          </View>

          {step === 'done' ? (
            <View
              className="items-center overflow-hidden px-[20px] py-[28px]"
              style={[styles.card, { backgroundColor: glass.bgStrong, borderColor: glass.border }]}
            >
              <View
                className="h-[68px] w-[68px] items-center justify-center rounded-pill"
                style={{ backgroundColor: colors.good }}
              >
                <Ionicons name="checkmark" size={34} color={colors.white} />
              </View>
              <Text className="mt-[16px] text-center font-bold text-[20px] text-ink">
                {t('auth.resetDoneTitle')}
              </Text>
              <Text className="mt-[6px] text-center text-[13px] leading-[19px] text-muted">
                {t('auth.resetDoneText')}
              </Text>
              <View className="mt-[20px] w-full">
                <Button
                  label={t('auth.backToLogin')}
                  size="lg"
                  onPress={() => {
                    light();
                    // Login allaqachon stack'da — unga qaytamiz (stack takrorlanmaydi).
                    if (navigation.canGoBack()) navigation.goBack();
                    else navigation.replace('Login');
                  }}
                />
              </View>
            </View>
          ) : (
            <>
              <Text className="mb-[6px] font-bold text-[24px] tracking-[-0.5px] text-ink">
                {step === 'request' ? t('auth.forgotTitle') : t('auth.resetTitle')}
              </Text>
              <Text className="mb-[18px] text-[13px] leading-[19px] text-muted">
                {step === 'request'
                  ? t('auth.forgotSubtitle')
                  : t('auth.resetSubtitle', { target: maskIdentifier(target) })}
              </Text>

              <View
                className="overflow-hidden p-[18px]"
                style={[styles.card, { backgroundColor: glass.bgStrong, borderColor: glass.border }]}
              >
                {step === 'request' ? (
                  <>
                    <View className="mb-[14px]">
                      <AuthTextField
                        ref={identifierRef}
                        testID="forgot-identifier"
                        label={
                          kind === 'phone'
                            ? t('auth.identifierLabelPhone')
                            : t('auth.identifierLabelEmail')
                        }
                        icon={kind === 'phone' ? 'phone-portrait-outline' : 'mail-outline'}
                        value={identifier}
                        onChangeText={handleIdentifierChange}
                        error={errors.identifier ? t(errors.identifier) : undefined}
                        placeholder={
                          kind === 'phone'
                            ? t('auth.identifierPlaceholderPhone')
                            : t('auth.identifierPlaceholderEmail')
                        }
                        inputMode={kind === 'phone' ? 'tel' : 'email'}
                        keyboardType={kind === 'phone' ? 'phone-pad' : 'email-address'}
                        autoComplete={kind === 'phone' ? 'tel' : 'email'}
                        textContentType={kind === 'phone' ? 'telephoneNumber' : 'emailAddress'}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={kind === 'phone' ? 17 : 120}
                        returnKeyType="done"
                        onSubmitEditing={() => void requestCode(false)}
                        labelRight={
                          <Pressable
                            onPress={() => changeKind(kind === 'phone' ? 'email' : 'phone')}
                            accessibilityRole="button"
                            accessibilityLabel={
                              kind === 'phone' ? t('auth.switchToEmail') : t('auth.switchToPhone')
                            }
                            hitSlop={8}
                          >
                            <Text className="text-[12px] font-semibold" style={{ color: colors.brandInk }}>
                              {kind === 'phone' ? t('auth.switchToEmail') : t('auth.switchToPhone')}
                            </Text>
                          </Pressable>
                        }
                      />
                    </View>

                    <AuthErrorBanner testID="forgot-banner" message={bannerMessage} />

                    <Button
                      testID="forgot-send"
                      label={t('auth.forgotSend')}
                      size="lg"
                      loading={busy !== 'idle'}
                      disabled={lockedSeconds > 0}
                      onPress={() => {
                        light();
                        void requestCode(false);
                      }}
                    />
                  </>
                ) : (
                  <>
                    <View className="mb-[12px] flex-row items-center justify-between rounded-btn px-[12px] py-[10px]"
                      style={{ backgroundColor: colors.sunken, borderWidth: 1, borderColor: colors.line }}
                    >
                      <View className="flex-1 flex-row items-center">
                        <Ionicons
                          name={kind === 'phone' ? 'phone-portrait-outline' : 'mail-outline'}
                          size={16}
                          color={colors.muted}
                        />
                        <Text className="ml-[8px] flex-1 text-[13px] text-ink">
                          {t('auth.otpSent', { target: maskIdentifier(target) })}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setStep('request');
                          setErrors({});
                          setErrorInfo(null);
                          setResendAt(null);
                          setDevCode(undefined);
                          setTimeout(() => identifierRef.current?.focus(), 60);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t('auth.otpChange')}
                        hitSlop={8}
                      >
                        <Text className="ml-[8px] text-[13px] font-semibold" style={{ color: colors.brandInk }}>
                          {t('auth.otpChange')}
                        </Text>
                      </Pressable>
                    </View>

                    <View className="mb-[14px]">
                      <OtpInput
                        ref={codeRef}
                        testID="forgot-code"
                        label={t('auth.otpCodeLabel')}
                        value={code}
                        onChangeText={(text) => {
                          setCode(text);
                          clearFieldError('code');
                        }}
                        error={errors.code ? t(errors.code) : undefined}
                        returnKeyType="next"
                        onSubmitEditing={() => passwordRef.current?.focus()}
                      />
                      {devCode ? (
                        <Text className="mt-[8px] text-[12px] text-muted">
                          {t('auth.otpDemoCode', { code: devCode })}
                        </Text>
                      ) : null}
                      <View className="mt-[8px] flex-row items-center">
                        {resendSeconds > 0 ? (
                          <Text className="text-[12px] text-muted">
                            {t('auth.otpResendIn', { seconds: resendSeconds })}
                          </Text>
                        ) : (
                          <Pressable
                            onPress={() => void requestCode(true)}
                            disabled={busy !== 'idle'}
                            accessibilityRole="button"
                            accessibilityLabel={t('auth.otpResend')}
                            accessibilityState={{ disabled: busy !== 'idle' }}
                            hitSlop={8}
                          >
                            <Text
                              className="text-[12px] font-semibold"
                              style={{ color: busy !== 'idle' ? colors.muted : colors.brandInk }}
                            >
                              {t('auth.otpResend')}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>

                    <View className="mb-[14px]">
                      <AuthTextField
                        ref={passwordRef}
                        testID="forgot-password"
                        label={t('auth.newPasswordLabel')}
                        icon="lock-closed-outline"
                        value={password}
                        onChangeText={(text) => {
                          setPassword(text);
                          clearFieldError('password');
                        }}
                        error={errors.password ? t(errors.password) : undefined}
                        placeholder={t('auth.newPasswordPlaceholder')}
                        secureTextEntry={!showPassword}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={128}
                        returnKeyType="next"
                        onSubmitEditing={() => confirmRef.current?.focus()}
                        rightSlot={
                          <Pressable
                            onPress={() => setShowPassword((value) => !value)}
                            accessibilityRole="button"
                            accessibilityLabel={
                              showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                            }
                            hitSlop={10}
                            style={styles.eyeButton}
                          >
                            <Ionicons
                              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                              size={20}
                              color={colors.muted}
                            />
                          </Pressable>
                        }
                      />
                      <PasswordStrength password={password} />
                    </View>

                    <View className="mb-[16px]">
                      <AuthTextField
                        ref={confirmRef}
                        testID="forgot-confirm"
                        label={t('auth.confirmPasswordLabel')}
                        icon="lock-closed-outline"
                        value={confirm}
                        onChangeText={(text) => {
                          setConfirm(text);
                          clearFieldError('confirm');
                        }}
                        error={errors.confirm ? t(errors.confirm) : undefined}
                        placeholder={t('auth.confirmPasswordPlaceholder')}
                        secureTextEntry={!showConfirm}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={128}
                        returnKeyType="done"
                        onSubmitEditing={() => void submitReset()}
                        rightSlot={
                          <Pressable
                            onPress={() => setShowConfirm((value) => !value)}
                            accessibilityRole="button"
                            accessibilityLabel={
                              showConfirm ? t('auth.hidePassword') : t('auth.showPassword')
                            }
                            hitSlop={10}
                            style={styles.eyeButton}
                          >
                            <Ionicons
                              name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                              size={20}
                              color={colors.muted}
                            />
                          </Pressable>
                        }
                      />
                    </View>

                    <AuthErrorBanner message={bannerMessage} />

                    <Button
                      testID="forgot-submit"
                      label={t('auth.resetSubmit')}
                      size="lg"
                      loading={busy !== 'idle'}
                      disabled={lockedSeconds > 0}
                      onPress={() => {
                        light();
                        void submitReset();
                      }}
                    />
                  </>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    maxWidth: 440,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    shadowColor: '#7A4A23',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  eyeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
