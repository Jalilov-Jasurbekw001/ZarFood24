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
import { describeAuthError, toAuthError } from '../auth/errors';
import {
  identifierFormSchema,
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
  const { colors, glass, resolved } = useTheme();
  const insets = useSafeAreaInsets();
  const { fadeStyle, shakeStyle, shake } = useAuthMotion();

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

  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resendSeconds = resendAt ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;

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

  const handlePhoneChange = (text: string) => {
    if (phoneDigitCount(text) === 0) setPhone('');
    else setPhone(formatPhoneInput(text));
    setErrors((prev) => {
      if (!('identifier' in prev)) return prev;
      const next = { ...prev };
      delete next.identifier;
      return next;
    });
  };

  const handleError = (err: unknown) => {
    const authErr = toAuthError(err);
    errorHaptic();
    shake();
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
        shake();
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
      shake();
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

  const bannerMessage = errorInfo
    ? errorInfo.params
      ? t(errorInfo.key, errorInfo.params)
      : t(errorInfo.key)
    : null;

  const loading = busy !== 'idle';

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
              {t('auth.registerTitle')}
            </Text>
            <Text className="mt-[4px] text-center text-[13px] leading-[19px] text-muted">
              {t('auth.registerSubtitle')}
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
                  <View
                    className="mb-[12px] flex-row items-center justify-between rounded-btn px-[12px] py-[10px]"
                    style={{
                      backgroundColor: colors.sunken,
                      borderWidth: 1,
                      borderColor: colors.line,
                    }}
                  >
                    <View className="flex-1 flex-row items-center">
                      <Ionicons name="phone-portrait-outline" size={16} color={colors.muted} />
                      <Text numberOfLines={1} className="ml-[8px] flex-1 text-[13px] text-ink">
                        {t('auth.otpSent', { target: maskIdentifier(phone) })}
                      </Text>
                    </View>
                    <Pressable
                      onPress={goBack}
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

                  <View className="mb-[14px]">
                    <OtpInput
                      ref={codeRef}
                      testID="register-code"
                      label={t('auth.otpCodeLabel')}
                      value={code}
                      onChangeText={(text) => {
                        setCode(text);
                        setErrors((prev) => {
                          if (!('code' in prev)) return prev;
                          const next = { ...prev };
                          delete next.code;
                          return next;
                        });
                      }}
                      error={errors.code ? t(errors.code) : undefined}
                      onSubmitEditing={() => void submitCode()}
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
                          disabled={loading}
                          accessibilityRole="button"
                          accessibilityLabel={t('auth.otpResend')}
                          accessibilityState={{ disabled: loading }}
                          hitSlop={8}
                        >
                          <Text
                            className="text-[12px] font-semibold"
                            style={{ color: loading ? colors.muted : colors.brandInk }}
                          >
                            {t('auth.otpResend')}
                          </Text>
                        </Pressable>
                      )}
                    </View>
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
            <Text className="text-[13px] text-muted">{t('auth.haveAccount')}</Text>
            <Pressable
              testID="register-login-link"
              onPress={() => {
                light();
                if (navigation.canGoBack()) navigation.goBack();
                else navigation.replace('Login');
              }}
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
        </Animated.View>
      </ScrollView>

      <AuthSuccessOverlay
        visible={success}
        title={t('auth.registerSuccessTitle')}
        subtitle={t('auth.registerSuccessSubtitle')}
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
});
