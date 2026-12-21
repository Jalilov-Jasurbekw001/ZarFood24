import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { describeAuthError, formatRetryAfter, toAuthError } from '../auth/errors';
import type { LoginMethod } from '../auth/types';
import {
  identifierFormSchema,
  loginSchema,
  otpFormSchema,
  parseForm,
  type FieldErrors,
} from '../auth/validation';
import { AuthErrorBanner } from '../components/auth/AuthErrorBanner';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthSuccessOverlay } from '../components/auth/AuthSuccessOverlay';
import { AuthTextField, type AuthTextInputRef } from '../components/auth/AuthTextField';
import { DemoNote } from '../components/auth/DemoNote';
import { FestiveButton } from '../components/auth/FestiveButton';
import { LoginCard } from '../components/auth/LoginCard';
import { NewYearBackdrop } from '../components/auth/NewYearBackdrop';
import { OtpHelper } from '../components/auth/OtpHelper';
import { OtpInput, type OtpInputRef } from '../components/auth/OtpInput';
import { OtpTargetBox } from '../components/auth/OtpTargetBox';
import { PasswordVisibilityButton } from '../components/auth/PasswordVisibilityButton';
import { useAuthMotion } from '../components/auth/useAuthMotion';
import { useStepBack } from '../components/auth/useStepBack';
import { Text } from '../components/Text';
import { error as errorHaptic, light, success as successHaptic } from '../lib/haptics';
import { formatPhoneInput, phoneDigitCount } from '../lib/phone';
import type { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { useOnboardingStore } from '../store/onboarding';
import { festiveGlass, festiveTokens } from '../theme/festive';
import { ThemeContext, themeVars, useTheme } from '../theme/ThemeContext';
import type { ThemeContextValue } from '../theme/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

type Busy = 'idle' | 'sending' | 'resending' | 'submitting' | 'verifying';
type OtpStep = 'identifier' | 'code';

const SUCCESS_NAVIGATION_DELAY_MS = 750;

export function LoginScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const appTheme = useTheme();
  // Yangi yil palitrasi: faqat login ekranida global theme ustidan qo'llanadi.
  const colors = festiveTokens;
  const festiveTheme = useMemo<ThemeContextValue>(
    () => ({ ...appTheme, mode: 'dark', resolved: 'dark', colors: festiveTokens, glass: festiveGlass }),
    [appTheme],
  );
  const motion = useAuthMotion();

  const login = useAuthStore((state) => state.login);
  const requestOtp = useAuthStore((state) => state.requestOtp);
  const verifyOtp = useAuthStore((state) => state.verifyOtp);

  const [method, setMethod] = useState<LoginMethod>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);

  const [otpStep, setOtpStep] = useState<OtpStep>('identifier');
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>(undefined);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const [errors, setErrors] = useState<FieldErrors>({});
  const [errorInfo, setErrorInfo] = useState<ReturnType<typeof describeAuthError> | null>(null);
  const [busy, setBusy] = useState<Busy>('idle');
  const [success, setSuccess] = useState(false);
  const [focusedControl, setFocusedControl] = useState<string | null>(null);

  const identifierRef = useRef<AuthTextInputRef>(null);
  const passwordRef = useRef<AuthTextInputRef>(null);
  const otpRef = useRef<OtpInputRef>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resendSeconds = resendAt ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  const lockedSeconds = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;

  // Blok yoki qayta yuborish taymeri faqat kerak bo'lganda ishlaydi.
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

  // Kod yuborilgach kiritish maydoniga fokus.
  useEffect(() => {
    if (otpStep !== 'code' || method !== 'otp') return;
    const id = setTimeout(() => otpRef.current?.focus(), 80);
    return () => clearTimeout(id);
  }, [otpStep, method]);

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

  const clearFormError = () => {
    setErrors({});
    setErrorInfo(null);
  };

  const handlePhoneChange = (text: string) => {
    setIdentifier(phoneDigitCount(text) === 0 ? '' : formatPhoneInput(text));
    clearFieldError('identifier');
  };

  const backToOtpIdentifier = () => {
    setOtpStep('identifier');
    setOtpCode('');
    clearFormError();
    setTimeout(() => identifierRef.current?.focus(), 60);
  };

  // Android "orqaga" tugmasi kod qadamida maydon tanlashga qaytaradi.
  useStepBack(method === 'otp' && otpStep === 'code', backToOtpIdentifier);

  const switchMethod = (next: LoginMethod) => {
    if (next === method) return;
    light();
    setMethod(next);
    clearFormError();
    setOtpStep('identifier');
    setOtpCode('');
    setDevCode(undefined);
    setResendAt(null);
  };

  const handleAuthError = (err: unknown) => {
    const authErr = toAuthError(err);
    errorHaptic();
    motion.shake();
    if (authErr.code === 'ACCOUNT_LOCKED') {
      const current = Date.now();
      setNow(current);
      setLockedUntil(current + (authErr.retryAfterSec ?? 900) * 1000);
      setErrorInfo(describeAuthError(authErr));
      return;
    }
    if (authErr.code === 'OTP_INVALID' || authErr.code === 'OTP_EXPIRED') {
      setErrors((prev) => ({ ...prev, code: 'auth.errors.otpCode' }));
      return;
    }
    setErrorInfo(describeAuthError(authErr));
  };

  const completeLogin = () => {
    successHaptic();
    setSuccess(true);
    successTimer.current = setTimeout(() => {
      useOnboardingStore.getState().complete();
      // Stack'ni tozalaymiz: Profil -> Login kabi holatda eski Tabs ostida
      // qolib, ikkita tab navigator paydo bo'lmasin.
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    }, SUCCESS_NAVIGATION_DELAY_MS);
  };

  const submitPassword = async () => {
    if (busy !== 'idle' || success) return;
    setErrorInfo(null);
    const parsed = parseForm(loginSchema, { identifier, password, remember });
    if (!parsed.ok) {
      setErrors(parsed.errors);
      errorHaptic();
      motion.shake();
      return;
    }
    setErrors({});
    setBusy('submitting');
    try {
      await login(parsed.data);
      completeLogin();
    } catch (err) {
      handleAuthError(err);
    } finally {
      setBusy('idle');
    }
  };

  const requestCode = async (isResend: boolean) => {
    if (busy !== 'idle' || success) return;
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
    const target = isResend ? otpTarget : identifier;
    setBusy(isResend ? 'resending' : 'sending');
    try {
      const result = await requestOtp(target);
      const current = Date.now();
      setNow(current);
      setOtpTarget(target);
      setDevCode(result.devCode);
      setResendAt(current + (result.retryAfterSec || 60) * 1000);
      setOtpStep('code');
      setOtpCode('');
    } catch (err) {
      const authErr = toAuthError(err);
      if (authErr.code === 'TOO_MANY_REQUESTS' && authErr.retryAfterSec) {
        setResendAt(Date.now() + authErr.retryAfterSec * 1000);
      }
      handleAuthError(authErr);
    } finally {
      setBusy('idle');
    }
  };

  const submitOtp = async () => {
    if (busy !== 'idle' || success) return;
    setErrorInfo(null);
    const parsed = parseForm(otpFormSchema, { code: otpCode, remember });
    if (!parsed.ok) {
      setErrors(parsed.errors);
      errorHaptic();
      motion.shake();
      return;
    }
    setErrors({});
    setBusy('verifying');
    try {
      await verifyOtp({ identifier: otpTarget, code: parsed.data.code, remember });
      completeLogin();
    } catch (err) {
      handleAuthError(err);
    } finally {
      setBusy('idle');
    }
  };

  const continueAsGuest = () => {
    light();
    useOnboardingStore.getState().complete();
    navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  };

  const goBack = () => {
    light();
    if (navigation.canGoBack()) navigation.goBack();
    else continueAsGuest();
  };

  const openForgot = () => {
    light();
    const prefilled = phoneDigitCount(identifier) >= 9 ? identifier : undefined;
    navigation.navigate('ForgotPassword', prefilled ? { identifier: prefilled } : undefined);
  };

  const openRegister = () => {
    light();
    navigation.navigate('Register');
  };

  const primaryLabel =
    method === 'password'
      ? t('auth.submit')
      : otpStep === 'identifier'
        ? t('auth.otpSend')
        : t('auth.otpVerify');
  const primaryLoading = busy !== 'idle';
  const primaryDisabled = lockedSeconds > 0 || success;

  const bannerMessage =
    lockedSeconds > 0
      ? t('auth.errors.locked', { time: formatRetryAfter(lockedSeconds) })
      : errorInfo
        ? errorInfo.params
          ? t(errorInfo.key, errorInfo.params)
          : t(errorInfo.key)
        : null;

  const showIdentifierField = method === 'password' || otpStep === 'identifier';
  const showPasswordField = method === 'password';
  const showOtpField = method === 'otp' && otpStep === 'code';

  return (
    <ThemeContext.Provider value={festiveTheme}>
      <View className="flex-1" style={themeVars(festiveTokens)}>
        <StatusBar style="light" />
        <NewYearBackdrop dark={appTheme.resolved === 'dark'} />
        <AuthLayout
          motion={motion}
          onBack={goBack}
          backTestID="login-back"
          showLogo
          festive
          badge={t('auth.newYearBadge')}
          title={t('auth.newYearGreeting')}
          subtitle={t('auth.subtitle')}
        >
        <LoginCard motion={motion}>
          <View
            className="mb-[18px] flex-row rounded-pill p-[4px]"
            accessibilityRole="tablist"
            style={{
              backgroundColor: colors.sunken,
              borderWidth: 1,
              borderColor: colors.line,
            }}
          >
            {(['password', 'otp'] as const).map((item) => {
              const active = method === item;
              const label = item === 'password' ? t('auth.passwordMethod') : t('auth.otpMethod');
              return (
                <Pressable
                  key={item}
                  testID={`login-method-${item}`}
                  onPress={() => switchMethod(item)}
                  onFocus={() => setFocusedControl(`method-${item}`)}
                  onBlur={() => setFocusedControl(null)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  aria-selected={active}
                  accessibilityLabel={label}
                  className="flex-1 items-center justify-center rounded-pill"
                  style={{
                    minHeight: 40,
                    borderWidth: 1,
                    borderColor:
                      focusedControl === `method-${item}` ? colors.brand : 'transparent',
                    backgroundColor: active ? colors.brandSoft : 'transparent',
                  }}
                >
                  <Text
                    className="text-[13px] font-semibold"
                    style={{ color: active ? colors.brandInk : colors.muted }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {showIdentifierField ? (
            <View className="mb-[16px]">
              <AuthTextField
                ref={identifierRef}
                testID="login-identifier"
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
                returnKeyType={method === 'password' ? 'next' : 'done'}
                onSubmitEditing={() => {
                  if (method === 'password') passwordRef.current?.focus();
                  else void requestCode(false);
                }}
              />
            </View>
          ) : null}

          {showPasswordField ? (
            <View className="mb-[14px]">
              <AuthTextField
                ref={passwordRef}
                testID="login-password"
                label={t('auth.passwordLabel')}
                icon="lock-closed-outline"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearFieldError('password');
                }}
                error={errors.password ? t(errors.password) : undefined}
                secureTextEntry={!showPassword}
                autoComplete="current-password"
                textContentType="password"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={128}
                returnKeyType="done"
                onSubmitEditing={() => void submitPassword()}
                editable={!success}
                rightSlot={
                  <PasswordVisibilityButton
                    testID="login-password-toggle"
                    visible={showPassword}
                    onToggle={() => setShowPassword((value) => !value)}
                  />
                }
                labelRight={
                  <Pressable
                    testID="login-forgot"
                    onPress={openForgot}
                    onFocus={() => setFocusedControl('forgot')}
                    onBlur={() => setFocusedControl(null)}
                    accessibilityRole="button"
                    accessibilityLabel={t('auth.forgot')}
                    hitSlop={8}
                  >
                    <Text
                      className="text-[12px] font-semibold"
                      style={{
                        color: colors.brandInk,
                        textDecorationLine: focusedControl === 'forgot' ? 'underline' : 'none',
                      }}
                    >
                      {t('auth.forgot')}
                    </Text>
                  </Pressable>
                }
              />
            </View>
          ) : null}

          {method === 'otp' && otpStep === 'identifier' ? (
            <Text className="mb-[14px] text-[13px] leading-[19px] text-muted">
              {t('auth.otpHint')}
            </Text>
          ) : null}

          {showOtpField ? (
            <View className="mb-[14px]">
              <OtpTargetBox
                target={otpTarget}
                onChange={backToOtpIdentifier}
                changeTestID="login-otp-change"
              />
              <OtpInput
                ref={otpRef}
                testID="login-otp"
                label={t('auth.otpCodeLabel')}
                value={otpCode}
                onChangeText={(text) => {
                  setOtpCode(text);
                  clearFieldError('code');
                }}
                error={errors.code ? t(errors.code) : undefined}
                onSubmitEditing={() => void submitOtp()}
              />
              <OtpHelper
                devCode={devCode}
                resendSeconds={resendSeconds}
                onResend={() => void requestCode(true)}
                resendDisabled={primaryLoading}
                resendTestID="login-otp-resend"
              />
            </View>
          ) : null}

          <Pressable
            testID="login-remember"
            onPress={() => setRemember((value) => !value)}
            onFocus={() => setFocusedControl('remember')}
            onBlur={() => setFocusedControl(null)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            aria-checked={remember}
            accessibilityLabel={t('auth.remember')}
            hitSlop={6}
            className="mb-[14px] flex-row items-center self-start"
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 7,
                borderWidth: 2,
                borderColor: remember
                  ? colors.brand
                  : focusedControl === 'remember'
                    ? colors.brandInk
                    : colors.line,
                backgroundColor: remember ? colors.brand : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {remember ? (
                <Ionicons name="checkmark" size={15} color={colors.onBrand} />
              ) : null}
            </View>
            <Text className="ml-[8px] text-[13px] text-ink">{t('auth.remember')}</Text>
          </Pressable>

          <AuthErrorBanner testID="login-banner" message={bannerMessage} />

          <FestiveButton
            testID={
              method === 'password'
                ? 'login-submit'
                : otpStep === 'identifier'
                  ? 'login-otp-send'
                  : 'login-otp-verify'
            }
            label={primaryLabel}
            loading={primaryLoading}
            disabled={primaryDisabled}
            onPress={() => {
              light();
              if (method === 'password') void submitPassword();
              else if (otpStep === 'identifier') void requestCode(false);
              else void submitOtp();
            }}
          />

          <DemoNote />
        </LoginCard>

        <View className="mt-[18px] flex-row items-center justify-center">
          <Text className="text-[13px] text-muted">{t('auth.noAccount')}</Text>
          <Pressable
            testID="login-register"
            onPress={openRegister}
            onFocus={() => setFocusedControl('register')}
            onBlur={() => setFocusedControl(null)}
            accessibilityRole="button"
            accessibilityLabel={t('auth.register')}
            hitSlop={8}
            className="ml-[6px] py-[2px]"
          >
            <Text
              className="text-[13px] font-semibold"
              style={{
                color: colors.brandInk,
                textDecorationLine: focusedControl === 'register' ? 'underline' : 'none',
              }}
            >
              {t('auth.register')}
            </Text>
          </Pressable>
        </View>

        <Pressable
          testID="login-guest"
          onPress={continueAsGuest}
          onFocus={() => setFocusedControl('guest')}
          onBlur={() => setFocusedControl(null)}
          accessibilityRole="button"
          accessibilityLabel={t('auth.continueGuest')}
          hitSlop={8}
          className="mt-[12px] items-center py-[4px]"
        >
          <Text
            className="text-[12px] font-medium text-muted"
            style={{ textDecorationLine: focusedControl === 'guest' ? 'underline' : 'none' }}
          >
            {t('auth.continueGuest')}
          </Text>
        </Pressable>
        </AuthLayout>

        <AuthSuccessOverlay
          visible={success}
          festive
          title={t('auth.successTitle')}
          subtitle={t('auth.successSubtitle')}
        />
      </View>
    </ThemeContext.Provider>
  );
}
