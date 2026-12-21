import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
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
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEMO_OTP_CODE } from '../api/demoAuth';
import { isDemoAuth } from '../api/authApi';
import { describeAuthError, formatRetryAfter, toAuthError } from '../auth/errors';
import type { LoginMethod } from '../auth/types';
import {
  identifierFormSchema,
  loginSchema,
  maskIdentifier,
  otpFormSchema,
  parseForm,
  type FieldErrors,
} from '../auth/validation';
import { AuthErrorBanner } from '../components/auth/AuthErrorBanner';
import { AuthSuccessOverlay } from '../components/auth/AuthSuccessOverlay';
import { AuthTextField } from '../components/auth/AuthTextField';
import { OtpInput } from '../components/auth/OtpInput';
import { useAuthMotion } from '../components/auth/useAuthMotion';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { error as errorHaptic, light, success as successHaptic } from '../lib/haptics';
import { formatPhoneInput, phoneDigitCount } from '../lib/phone';
import type { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { useOnboardingStore } from '../store/onboarding';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

type Busy = 'idle' | 'sending' | 'resending' | 'submitting' | 'verifying';
type OtpStep = 'identifier' | 'code';

const SUCCESS_NAVIGATION_DELAY_MS = 750;

export function LoginScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, glass, resolved } = useTheme();
  const insets = useSafeAreaInsets();
  const { fadeStyle, shakeStyle, shake } = useAuthMotion();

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

  const identifierRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const otpRef = useRef<ComponentRef<typeof TextInput>>(null);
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
    if (phoneDigitCount(text) === 0) {
      setIdentifier('');
    } else {
      setIdentifier(formatPhoneInput(text));
    }
    clearFieldError('identifier');
  };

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
    shake();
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
      shake();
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
        shake();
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
      shake();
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
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 16,
          justifyContent: 'center',
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <Animated.View className="w-full self-center" style={[styles.content, fadeStyle]}>
          <View className="mb-[12px] flex-row items-center">
            <Pressable
              testID="login-back"
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel={t('auth.back')}
              hitSlop={8}
              style={[
                styles.iconButton,
                { backgroundColor: glass.bg, borderColor: glass.border },
              ]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.ink} />
            </Pressable>
          </View>

          {/* Logotip, sarlavha va qisqa tavsif — markazda. */}
          <View className="items-center">
            <View className="flex-row items-center">
              <View style={styles.logoShadow}>
                <LinearGradient
                  colors={[colors.brand, colors.brandDeep]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.logo}
                >
                  <Ionicons name="fast-food" size={24} color={colors.onBrand} />
                </LinearGradient>
              </View>
              <Text className="ml-[10px] font-bold text-[22px] tracking-[-0.6px] text-ink">
                ZarFood<Text style={{ color: colors.brand }}>24</Text>
              </Text>
            </View>
            <Text className="mt-[14px] text-center font-bold text-[26px] tracking-[-0.6px] text-ink">
              {t('auth.title')}
            </Text>
            <Text className="mt-[4px] text-center text-[13px] leading-[19px] text-muted">
              {t('auth.subtitle')}
            </Text>
          </View>

          <Animated.View className="mt-[20px]" style={shakeStyle}>
            <View
              className="overflow-hidden p-[20px]"
              style={[
                styles.card,
                {
                  backgroundColor: glass.bgStrong,
                  borderColor: glass.border,
                  shadowColor: glass.shadowColor,
                  shadowOpacity: resolved === 'dark' ? 0.4 : 0.14,
                },
              ]}
            >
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
                  const label =
                    item === 'password' ? t('auth.passwordMethod') : t('auth.otpMethod');
                  return (
                    <Pressable
                      key={item}
                      testID={`login-method-${item}`}
                      onPress={() => switchMethod(item)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      aria-selected={active}
                      accessibilityLabel={label}
                      className="flex-1 items-center justify-center rounded-pill"
                      style={{
                        minHeight: 40,
                        backgroundColor: active ? colors.surface : 'transparent',
                      }}
                    >
                      <Text
                        className="text-[13px] font-semibold"
                        style={{ color: active ? colors.ink : colors.muted }}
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
                      <Pressable
                        testID="login-password-toggle"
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
                    labelRight={
                      <Pressable
                        testID="login-forgot"
                        onPress={openForgot}
                        accessibilityRole="button"
                        accessibilityLabel={t('auth.forgot')}
                        hitSlop={8}
                      >
                        <Text className="text-[12px] font-semibold" style={{ color: colors.brandInk }}>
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
                  <View
                    className="mb-[12px] flex-row items-center justify-between rounded-btn px-[12px] py-[10px]"
                    style={{
                      backgroundColor: colors.sunken,
                      borderWidth: 1,
                      borderColor: colors.line,
                    }}
                  >
                    <View className="flex-1 flex-row items-center">
                      <Ionicons
                        name="phone-portrait-outline"
                        size={16}
                        color={colors.muted}
                      />
                      <Text numberOfLines={1} className="ml-[8px] flex-1 text-[13px] text-ink">
                        {t('auth.otpSent', { target: maskIdentifier(otpTarget) })}
                      </Text>
                    </View>
                    <Pressable
                      testID="login-otp-change"
                      onPress={() => {
                        setOtpStep('identifier');
                        setOtpCode('');
                        setErrors({});
                        setErrorInfo(null);
                        setTimeout(() => identifierRef.current?.focus(), 60);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t('auth.otpChange')}
                      hitSlop={8}
                    >
                      <Text
                        className="ml-[8px] text-[13px] font-semibold"
                        style={{ color: colors.brandInk }}
                      >
                        {t('auth.otpChange')}
                      </Text>
                    </Pressable>
                  </View>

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
                        testID="login-otp-resend"
                        onPress={() => void requestCode(true)}
                        disabled={primaryLoading}
                        accessibilityRole="button"
                        accessibilityLabel={t('auth.otpResend')}
                        accessibilityState={{ disabled: primaryLoading }}
                        hitSlop={8}
                      >
                        <Text
                          className="text-[12px] font-semibold"
                          style={{ color: primaryLoading ? colors.muted : colors.brandInk }}
                        >
                          {t('auth.otpResend')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              ) : null}

              <Pressable
                testID="login-remember"
                onPress={() => setRemember((value) => !value)}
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
                    borderColor: remember ? colors.brand : colors.line,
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

              <Button
                testID={
                  method === 'password'
                    ? 'login-submit'
                    : otpStep === 'identifier'
                      ? 'login-otp-send'
                      : 'login-otp-verify'
                }
                label={primaryLabel}
                size="lg"
                loading={primaryLoading}
                disabled={primaryDisabled}
                onPress={() => {
                  light();
                  if (method === 'password') void submitPassword();
                  else if (otpStep === 'identifier') void requestCode(false);
                  else void submitOtp();
                }}
              />

              {isDemoAuth ? (
                <View
                  className="mt-[14px] flex-row items-start rounded-btn px-[12px] py-[8px]"
                  style={{
                    backgroundColor: glass.bg,
                    borderWidth: 1,
                    borderColor: glass.border,
                  }}
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={15}
                    color={colors.muted}
                    style={{ marginTop: 1 }}
                  />
                  <Text className="ml-[6px] flex-1 text-[11px] leading-[16px] text-muted">
                    {t('auth.demoNote', { code: DEMO_OTP_CODE })}
                  </Text>
                </View>
              ) : null}
            </View>
          </Animated.View>

          <View className="mt-[18px] flex-row items-center justify-center">
            <Text className="text-[13px] text-muted">{t('auth.noAccount')}</Text>
            <Pressable
              testID="login-register"
              onPress={openRegister}
              accessibilityRole="button"
              accessibilityLabel={t('auth.register')}
              hitSlop={8}
              className="ml-[6px] py-[2px]"
            >
              <Text className="text-[13px] font-semibold" style={{ color: colors.brandInk }}>
                {t('auth.register')}
              </Text>
            </Pressable>
          </View>

          <Pressable
            testID="login-guest"
            onPress={continueAsGuest}
            accessibilityRole="button"
            accessibilityLabel={t('auth.continueGuest')}
            hitSlop={8}
            className="mt-[12px] items-center py-[4px]"
          >
            <Text className="text-[12px] font-medium text-muted">{t('auth.continueGuest')}</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>

      <AuthSuccessOverlay
        visible={success}
        title={t('auth.successTitle')}
        subtitle={t('auth.successSubtitle')}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    maxWidth: 420,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoShadow: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#FF7A00',
    shadowColor: '#FF7A00',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logo: {
    flex: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 28,
    borderWidth: 1,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
  eyeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
