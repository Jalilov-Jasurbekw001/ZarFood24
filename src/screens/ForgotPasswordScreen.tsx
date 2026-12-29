import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { describeAuthError, formatRetryAfter, toAuthError } from '../auth/errors';
import {
  identifierFormSchema,
  maskIdentifier,
  parseForm,
  resetPasswordFormSchema,
  type FieldErrors,
} from '../auth/validation';
import { AuthErrorBanner } from '../components/auth/AuthErrorBanner';
import { AuthCard, AuthLayout } from '../components/auth/AuthLayout';
import { AuthTextField, type AuthTextInputRef } from '../components/auth/AuthTextField';
import { OtpHelper } from '../components/auth/OtpHelper';
import { OtpInput, type OtpInputRef } from '../components/auth/OtpInput';
import { OtpTargetBox } from '../components/auth/OtpTargetBox';
import { PasswordStrength } from '../components/auth/PasswordStrength';
import { PasswordVisibilityButton } from '../components/auth/PasswordVisibilityButton';
import { useAuthMotion } from '../components/auth/useAuthMotion';
import { useStepBack } from '../components/auth/useStepBack';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { error as errorHaptic, light, success as successHaptic } from '../lib/haptics';
import { formatPhoneInput, normalizePhone, phoneDigitCount } from '../lib/phone';
import type { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

type Step = 'request' | 'reset' | 'done';
type Busy = 'idle' | 'sending' | 'resending' | 'submitting';

/**
 * "Parolni unutdingizmi?" oqimi (faqat telefon raqami):
 * 1) telefon -> tasdiqlash kodi yuboriladi;
 * 2) kod + yangi parol -> parol yangilanadi, eski sessiyalar yopiladi;
 * 3) muvaffaqiyat -> Kirish ekraniga qaytish.
 */
export function ForgotPasswordScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const motion = useAuthMotion();

  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const resetPassword = useAuthStore((state) => state.resetPassword);

  const initialRaw = route.params?.identifier?.trim() ?? '';
  const initialIdentifier =
    initialRaw.length > 0 && normalizePhone(initialRaw) ? formatPhoneInput(initialRaw) : '';

  const [step, setStep] = useState<Step>('request');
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

  const identifierRef = useRef<AuthTextInputRef>(null);
  const codeRef = useRef<OtpInputRef>(null);
  const passwordRef = useRef<AuthTextInputRef>(null);
  const confirmRef = useRef<AuthTextInputRef>(null);

  const resendSeconds = resendAt ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  const lockedSeconds = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;
  const loading = busy !== 'idle';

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

  const handlePhoneChange = (text: string) => {
    setIdentifier(phoneDigitCount(text) === 0 ? '' : formatPhoneInput(text));
    clearFieldError('identifier');
  };

  const handleError = (err: unknown) => {
    const authErr = toAuthError(err);
    errorHaptic();
    motion.shake();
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
        motion.shake();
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
      setTarget(currentTarget);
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
      motion.shake();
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
      Keyboard.dismiss();
      setStep('done');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy('idle');
    }
  };

  const backToRequest = () => {
    setStep('request');
    setErrors({});
    setErrorInfo(null);
    setResendAt(null);
    setDevCode(undefined);
    setTimeout(() => identifierRef.current?.focus(), 60);
  };

  const goBack = () => {
    light();
    if (step === 'reset') {
      backToRequest();
      return;
    }
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Login');
  };

  // Android "orqaga" tugmasi yangi parol qadamida telefon maydoniga qaytaradi.
  useStepBack(step === 'reset', backToRequest);

  const bannerMessage =
    lockedSeconds > 0
      ? t('auth.errors.locked', { time: formatRetryAfter(lockedSeconds) })
      : errorInfo
        ? errorInfo.params
          ? t(errorInfo.key, errorInfo.params)
          : t(errorInfo.key)
        : null;

  return (
    <AuthLayout
      motion={motion}
      onBack={goBack}
      title={
        step === 'request'
          ? t('auth.forgotTitle')
          : step === 'reset'
            ? t('auth.resetTitle')
            : undefined
      }
      subtitle={
        step === 'request'
          ? t('auth.forgotSubtitle')
          : step === 'reset'
            ? t('auth.resetSubtitle', { target: maskIdentifier(target) })
            : undefined
      }
    >
      {step === 'done' ? (
        <AuthCard motion={motion} padded={false} style={styles.doneCard}>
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
        </AuthCard>
      ) : (
        <AuthCard motion={motion}>
          {step === 'request' ? (
            <>
              <View className="mb-[16px]">
                <AuthTextField
                  ref={identifierRef}
                  testID="forgot-identifier"
                  label={t('auth.identifierLabelPhone')}
                  icon="phone-portrait-outline"
                  value={identifier}
                  onChangeText={handlePhoneChange}
                  error={errors.identifier ? t(errors.identifier) : undefined}
                  inputMode="tel"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  maxLength={17}
                  returnKeyType="done"
                  onSubmitEditing={() => void requestCode(false)}
                />
              </View>

              <AuthErrorBanner testID="forgot-banner" message={bannerMessage} />

              <Button
                testID="forgot-send"
                label={t('auth.forgotSend')}
                size="lg"
                loading={loading}
                disabled={lockedSeconds > 0}
                onPress={() => {
                  light();
                  void requestCode(false);
                }}
              />
            </>
          ) : (
            <>
              <OtpTargetBox target={target} onChange={backToRequest} />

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
                <OtpHelper
                  devCode={devCode}
                  resendSeconds={resendSeconds}
                  onResend={() => void requestCode(true)}
                  resendDisabled={loading}
                />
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
                  secureTextEntry={!showPassword}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  rightSlot={
                    <PasswordVisibilityButton
                      visible={showPassword}
                      onToggle={() => setShowPassword((value) => !value)}
                    />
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
                  secureTextEntry={!showConfirm}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  returnKeyType="done"
                  onSubmitEditing={() => void submitReset()}
                  rightSlot={
                    <PasswordVisibilityButton
                      visible={showConfirm}
                      onToggle={() => setShowConfirm((value) => !value)}
                    />
                  }
                />
              </View>

              <AuthErrorBanner message={bannerMessage} />

              <Button
                testID="forgot-submit"
                label={t('auth.resetSubmit')}
                size="lg"
                loading={loading}
                disabled={lockedSeconds > 0}
                onPress={() => {
                  light();
                  void submitReset();
                }}
              />
            </>
          )}
        </AuthCard>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  doneCard: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 30,
  },
});
