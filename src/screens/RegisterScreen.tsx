import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { describeAuthError, toAuthError } from '../auth/errors';
import {
  identifierFormSchema,
  otpFormSchema,
  parseForm,
  type FieldErrors,
} from '../auth/validation';
import { AuthErrorBanner } from '../components/auth/AuthErrorBanner';
import { AuthCard, AuthLayout } from '../components/auth/AuthLayout';
import { AuthSuccessOverlay } from '../components/auth/AuthSuccessOverlay';
import { AuthTextField, type AuthTextInputRef } from '../components/auth/AuthTextField';
import { DemoNote } from '../components/auth/DemoNote';
import { OtpHelper } from '../components/auth/OtpHelper';
import { OtpInput, type OtpInputRef } from '../components/auth/OtpInput';
import { OtpTargetBox } from '../components/auth/OtpTargetBox';
import { useAuthMotion } from '../components/auth/useAuthMotion';
import { useStepBack } from '../components/auth/useStepBack';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { error as errorHaptic, light, success as successHaptic } from '../lib/haptics';
import { formatPhoneInput, phoneDigitCount } from '../lib/phone';
import type { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { useOnboardingStore } from '../store/onboarding';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

type Busy = 'idle' | 'sending' | 'resending' | 'verifying';
type Step = 'phone' | 'code';

const SUCCESS_NAVIGATION_DELAY_MS = 750;

/**
 * Ro'yxatdan o'tish — faqat telefon raqami orqali:
 * 1) telefon raqami -> tasdiqlash kodi yuboriladi;
 * 2) 6 xonali kod -> hisob yaratiladi va foydalanuvchi tizimga kiradi.
 * Demo rejimda kod ekranda ko'rsatiladi (123456).
 */
export function RegisterScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const motion = useAuthMotion();

  const requestOtp = useAuthStore((state) => state.requestOtp);
  const verifyOtp = useAuthStore((state) => state.verifyOtp);

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>(undefined);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [errorInfo, setErrorInfo] = useState<ReturnType<typeof describeAuthError> | null>(null);
  const [busy, setBusy] = useState<Busy>('idle');
  const [success, setSuccess] = useState(false);

  const phoneRef = useRef<AuthTextInputRef>(null);
  const codeRef = useRef<OtpInputRef>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resendSeconds = resendAt ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  const loading = busy !== 'idle';

  useEffect(() => {
    if (!resendAt) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= resendAt) setResendAt(null);
    }, 500);
    return () => clearInterval(id);
  }, [resendAt]);

  useEffect(() => {
    if (step !== 'code') return;
    const id = setTimeout(() => codeRef.current?.focus(), 80);
    return () => clearTimeout(id);
  }, [step]);

  useEffect(
    () => () => {
      if (successTimer.current) clearTimeout(successTimer.current);
    },
    [],
  );

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handlePhoneChange = (text: string) => {
    setPhone(phoneDigitCount(text) === 0 ? '' : formatPhoneInput(text));
    clearFieldError('identifier');
  };

  const handleError = (err: unknown) => {
    const authErr = toAuthError(err);
    errorHaptic();
    motion.shake();
    if (authErr.code === 'OTP_INVALID' || authErr.code === 'OTP_EXPIRED') {
      setErrors((prev) => ({ ...prev, code: 'auth.errors.otpCode' }));
      return;
    }
    setErrorInfo(describeAuthError(authErr));
  };

  const completeRegister = () => {
    successHaptic();
    setSuccess(true);
    successTimer.current = setTimeout(() => {
      useOnboardingStore.getState().complete();
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    }, SUCCESS_NAVIGATION_DELAY_MS);
  };

  const requestCode = async (isResend: boolean) => {
    if (busy !== 'idle' || success) return;
    setErrorInfo(null);
    if (!isResend) {
      const parsed = parseForm(identifierFormSchema, { identifier: phone });
      if (!parsed.ok) {
        setErrors(parsed.errors);
        errorHaptic();
        motion.shake();
        return;
      }
      setErrors({});
    }
    setBusy(isResend ? 'resending' : 'sending');
    try {
      const result = await requestOtp(phone);
      const current = Date.now();
      setNow(current);
      setDevCode(result.devCode);
      setResendAt(current + (result.retryAfterSec || 60) * 1000);
      setStep('code');
      setCode('');
    } catch (err) {
      const authErr = toAuthError(err);
      if (authErr.code === 'TOO_MANY_REQUESTS' && authErr.retryAfterSec) {
        setResendAt(Date.now() + authErr.retryAfterSec * 1000);
      }
      handleError(authErr);
    } finally {
      setBusy('idle');
    }
  };

  const submitCode = async () => {
    if (busy !== 'idle' || success) return;
    setErrorInfo(null);
    const parsed = parseForm(otpFormSchema, { code, remember: false });
    if (!parsed.ok) {
      setErrors(parsed.errors);
      errorHaptic();
      motion.shake();
      return;
    }
    setErrors({});
    setBusy('verifying');
    try {
      await verifyOtp({ identifier: phone, code: parsed.data.code, remember: false });
      completeRegister();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy('idle');
    }
  };

  const goBack = () => {
    light();
    if (step === 'code') {
      setStep('phone');
      setCode('');
      setErrors({});
      setErrorInfo(null);
      setResendAt(null);
      setDevCode(undefined);
      setTimeout(() => phoneRef.current?.focus(), 60);
      return;
    }
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Login');
  };

  // Android "orqaga" tugmasi kod qadamida telefon maydoniga qaytaradi.
  useStepBack(step === 'code', goBack);

  const openLogin = () => {
    light();
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Login');
  };

  const bannerMessage = errorInfo
    ? errorInfo.params
      ? t(errorInfo.key, errorInfo.params)
      : t(errorInfo.key)
    : null;

  return (
    <>
      <AuthLayout
        motion={motion}
        onBack={goBack}
        showLogo
        title={t('auth.registerTitle')}
        subtitle={t('auth.registerSubtitle')}
      >
        <AuthCard motion={motion}>
          {step === 'phone' ? (
            <>
              <View className="mb-[16px]">
                <AuthTextField
                  ref={phoneRef}
                  testID="register-phone"
                  label={t('auth.identifierLabelPhone')}
                  icon="phone-portrait-outline"
                  value={phone}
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

              <Text className="mb-[14px] text-[12px] leading-[17px] text-muted">
                {t('auth.registerHint')}
              </Text>

              <AuthErrorBanner testID="register-banner" message={bannerMessage} />

              <Button
                testID="register-send"
                label={t('auth.registerSend')}
                size="lg"
                loading={loading}
                onPress={() => {
                  light();
                  void requestCode(false);
                }}
              />
            </>
          ) : (
            <>
              <OtpTargetBox target={phone} onChange={goBack} />

              <View className="mb-[14px]">
                <OtpInput
                  ref={codeRef}
                  testID="register-code"
                  label={t('auth.otpCodeLabel')}
                  value={code}
                  onChangeText={(text) => {
                    setCode(text);
                    clearFieldError('code');
                  }}
                  error={errors.code ? t(errors.code) : undefined}
                  onSubmitEditing={() => void submitCode()}
                />
                <OtpHelper
                  devCode={devCode}
                  resendSeconds={resendSeconds}
                  onResend={() => void requestCode(true)}
                  resendDisabled={loading}
                />
              </View>

              <AuthErrorBanner message={bannerMessage} />

              <Button
                testID="register-submit"
                label={t('auth.registerVerify')}
                size="lg"
                loading={loading}
                onPress={() => {
                  light();
                  void submitCode();
                }}
              />
            </>
          )}

          <DemoNote />
        </AuthCard>

        <View className="mt-[18px] flex-row items-center justify-center">
          <Text className="text-[13px] text-muted">{t('auth.haveAccount')}</Text>
          <Pressable
            testID="register-login-link"
            onPress={openLogin}
            accessibilityRole="button"
            accessibilityLabel={t('auth.loginLink')}
            hitSlop={8}
            className="ml-[6px] py-[2px]"
          >
            <Text className="text-[13px] font-semibold" style={{ color: colors.brandInk }}>
              {t('auth.loginLink')}
            </Text>
          </Pressable>
        </View>
      </AuthLayout>

      <AuthSuccessOverlay
        visible={success}
        title={t('auth.registerSuccessTitle')}
        subtitle={t('auth.registerSuccessSubtitle')}
      />
    </>
  );
}
