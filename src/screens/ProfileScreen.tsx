import { Ionicons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { GlassCard, GlassContainer, ModalScope } from '../components/GlassContainer';
import { ListRow } from '../components/ListRow';
import { PressableScale } from '../components/PressableScale';
import { ThemeToggle } from '../components/ThemeToggle';
import { SectionCard } from '../components/SectionCard';
import { alert } from '../lib/alert';
import { light } from '../lib/haptics';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { useAuthStore } from '../store/auth';
import { formatPhoneInput, phoneDigitCount, useCheckoutStore } from '../store/checkout';
import { useLocaleStore } from '../store/locale';
import { useOrdersStore } from '../store/orders';
import { useProfileStore } from '../store/profile';
import { themeVars, useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type ProfileNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Profile'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function Divider() {
  return <View className="h-[1px] bg-line" />;
}

function SheetModal({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { colors, resolved } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <ModalScope>
        {/* Klaviatura ochilganda panel yuqoriga suriladi — input va tugma yopilmaydi. */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[{ flex: 1, justifyContent: 'flex-end' }, themeVars(colors)]}
        >
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
        />
        <GlassContainer tone="strong" edge="top" radius={RADIUS.xl} padding={0} shadow blur={48} tint={resolved === 'dark' ? 'rgba(8, 12, 24, 0.78)' : 'rgba(255, 255, 255, 0.6)'}>
          <View
            className="px-[16px] pt-[10px]"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <View className="mb-[14px] h-[4px] w-[40px] self-center rounded-pill bg-line" />
            <Text className="mb-[12px] font-bold text-[17px] text-ink">{title}</Text>
            {children}
          </View>
        </GlassContainer>
        </KeyboardAvoidingView>
      </ModalScope>
    </Modal>
  );
}

export function ProfileScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const navigation = useNavigation<ProfileNav>();
  const insets = useSafeAreaInsets();

  const name = useProfileStore((state) => state.name);
  const phone = useProfileStore((state) => state.phone);
  const setName = useProfileStore((state) => state.setName);
  const setPhone = useProfileStore((state) => state.setPhone);

  const checkoutPhone = useCheckoutStore((state) => state.phone);
  const address = useCheckoutStore((state) => state.address);
  const payMethod = useCheckoutStore((state) => state.payMethod);
  const setAddress = useCheckoutStore((state) => state.setAddress);
  const setPayMethod = useCheckoutStore((state) => state.setPayMethod);
  const ordersCount = useOrdersStore((state) => state.orders.length);
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [profileOpen, setProfileOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [draftAddress, setDraftAddress] = useState(address);
  const migrated = useRef(false);

  // Telefon bir marta checkout'dan profile'ga ko'chiriladi.
  useEffect(() => {
    if (migrated.current) return;
    migrated.current = true;
    if (!phone && phoneDigitCount(checkoutPhone) >= 9) setPhone(checkoutPhone);
  }, [phone, checkoutPhone, setPhone]);

  const openProfile = () => {
    setDraftName(name);
    setDraftPhone(phone || '+998 ');
    setProfileOpen(true);
  };

  const openAddress = () => {
    setDraftAddress(address);
    setAddressOpen(true);
  };

  const saveProfile = () => {
    if (draftName.trim().length === 0) return;
    setName(draftName.trim());
    setPhone(draftPhone);
    setProfileOpen(false);
  };

  const saveAddress = () => {
    setAddress(draftAddress.trim());
    setAddressOpen(false);
  };

  const pickPayMethod = () => {
    light();
    alert(t('profile.payMethod'), undefined, [
      { text: t('profile.payCash'), onPress: () => setPayMethod('cash') },
      { text: t('profile.payCard'), onPress: () => setPayMethod('card') },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };


  /** Tanlov darhol i18n'ga qo'llanadi (store -> i18n) va persist qilinadi. */
  const pickLanguage = () => {
    light();
    alert(t('profile.language'), undefined, [
      { text: t('profile.languageUz'), onPress: () => setLocale('uz') },
      { text: t('profile.languageRu'), onPress: () => setLocale('ru') },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  const clearData = () => {
    alert(t('profile.clearDataTitle'), t('profile.clearDataText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('orders.clearAction'),
        style: 'destructive',
        onPress: () => {
          useOrdersStore.setState({ orders: [], activeOrderId: null });
          useCheckoutStore.setState({
            address: '',
            phone: '+998 ',
            comment: '',
            payMethod: 'cash',
            cardLast4: '',
          });
        },
      },
    ]);
  };

  const confirmLogout = () => {
    light();
    alert(t('auth.logoutConfirmTitle'), t('auth.logoutConfirmText'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.logout'), style: 'destructive', onPress: () => void logout() },
    ]);
  };

  const authName = authUser?.name?.trim() ?? '';
  const displayName =
    name.trim().length > 0
      ? name.trim()
      : authName.length > 0
        ? authName
        : t(authUser ? 'profile.userName' : 'profile.guestName');
  const hasName = name.trim().length > 0 || authName.length > 0;
  const initial = hasName ? displayName.charAt(0).toUpperCase() : t('profile.defaultInitial');
  const accountPhone = authUser?.phone ? formatPhoneInput(authUser.phone) : '';
  const secondaryLine =
    accountPhone || (phoneDigitCount(phone) >= 9 ? formatPhoneInput(phone) : t('profile.phoneMissing'));

  return (
    <View className="flex-1">
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 16,
          // Floating tab bar balandligi 72 + pastki inset + 16 bo'shliq.
          paddingBottom: 88 + Math.max(insets.bottom, 16),
        }}
      >
        <Text className="mb-[16px] font-bold text-[24px] text-ink">{t('nav.profile')}</Text>
        <GlassCard padding={16} radius={RADIUS.md}>
          <View className="flex-row items-center">
            <View className="h-[56px] w-[56px] items-center justify-center rounded-pill bg-brand-soft">
              <Text className="font-bold text-[20px] text-ink">{initial}</Text>
            </View>
            <View className="ml-[12px] mr-[8px] flex-1">
              <View className="flex-row items-center">
                <Text numberOfLines={1} className="shrink font-semibold text-[18px] text-ink">
                  {displayName}
                </Text>
                {!authUser && hasName ? (
                  <View className="ml-[8px] rounded-pill bg-brand-soft px-[8px] py-[2px]">
                    <Text
                      className="font-semibold text-[11px]"
                      style={{ color: colors.brandInk }}
                    >
                      {t('profile.guestName')}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} className="mt-[2px] text-[13px] text-muted">
                {secondaryLine}
              </Text>
            </View>
            <PressableScale
              onPress={openProfile}
              accessibilityLabel={t('profile.edit')}
              hitSlop={4}
              className="h-[40px] w-[40px] items-center justify-center rounded-pill bg-brand-soft"
            >
              <Ionicons name="pencil" size={16} color={colors.brandInk} />
            </PressableScale>
          </View>
          <View className="my-[14px] h-[1px] bg-line" />
          {authUser ? (
            <Button label={t('auth.logout')} variant="danger" onPress={confirmLogout} />
          ) : (
            <>
              <Text className="mb-[12px] text-[13px] leading-[18px] text-muted">
                {t('profile.guestHint')}
              </Text>
              <Button
                label={t('auth.login')}
                onPress={() => navigation.navigate('Login')}
                testID="profile-login"
              />
            </>
          )}
        </GlassCard>

        <SectionCard title={t('profile.ordersSection')} className="mt-[12px]">
          <ListRow
            icon="location-outline"
            label={t('profile.addresses')}
            value={address || t('profile.addressesPlaceholder')}
            onPress={openAddress}
          />
          <Divider />
          <ListRow
            icon="receipt-outline"
            label={t('profile.history')}
            value={t('profile.historyValue', { count: ordersCount })}
            onPress={() => navigation.navigate('Orders')}
          />
        </SectionCard>

        <SectionCard title={t('profile.settings')} className="mt-[12px]">
          <ListRow
            icon="card-outline"
            label={t('profile.payMethod')}
            value={payMethod === 'cash' ? t('profile.payCash') : t('profile.payCard')}
            onPress={pickPayMethod}
          />
          <Divider />
          <ListRow
            icon="language-outline"
            label={t('profile.language')}
            value={locale === 'uz' ? t('profile.languageUz') : t('profile.languageRu')}
            onPress={pickLanguage}
          />
          <Divider />
          <View className="py-[8px]">
            <Text className="mb-[8px] text-[13px] font-medium text-muted">
              {t('profile.theme')}
            </Text>
            <ThemeToggle />
          </View>
          <Divider />
          <ListRow
            icon="notifications-outline"
            label={t('profile.notifications')}
            value={t('common.soon')}
            chevron={false}
          />
        </SectionCard>

        <SectionCard title={t('profile.help')} className="mt-[12px]">
          <ListRow
            icon="call-outline"
            label={t('profile.support')}
            onPress={() => {
              Linking.openURL('tel:+998901234567').catch(() => {});
            }}
          />
          <Divider />
          <ListRow
            icon="information-circle-outline"
            label={t('profile.about')}
            onPress={() => alert(t('profile.about'), t('profile.aboutText'))}
          />
        </SectionCard>

        <Text className="mt-[16px] px-[4px] text-[12px] leading-[17px] text-muted">
          {t('profile.clearDataNote')}
        </Text>
        <ListRow
          icon="trash-outline"
          label={t('profile.clearData')}
          danger
          onPress={clearData}
        />

        <Text className="mt-[24px] text-center text-[12px] text-muted">
          {t('profile.footer')}
        </Text>
      </ScrollView>

      <SheetModal
        visible={profileOpen}
        title={t('profile.editTitle')}
        onClose={() => setProfileOpen(false)}
      >
        <Text className="font-semibold text-[13px] text-muted">{t('profile.name')}</Text>
        <TextInput underlineColorAndroid="transparent"
          value={draftName}
          onChangeText={setDraftName}
          accessibilityLabel={t('profile.name')}
          placeholder={t('profile.namePlaceholder')}
          placeholderTextColor={colors.muted}
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          maxFontSizeMultiplier={1.2}
          className="mb-[12px] mt-[4px] min-h-[48px] rounded-btn border border-line px-[12px] text-[15px] text-ink"
          style={{ fontFamily: 'Inter_400Regular' }}
        />
        <Text className="font-semibold text-[13px] text-muted">{t('profile.phone')}</Text>
        <TextInput underlineColorAndroid="transparent"
          value={draftPhone}
          onChangeText={(text) => setDraftPhone(formatPhoneInput(text))}
          accessibilityLabel={t('checkout.phone')}
          placeholder={t('checkout.phonePlaceholder')}
          placeholderTextColor={colors.muted}
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          keyboardType="phone-pad"
          maxLength={17}
          className="mb-[16px] mt-[4px] min-h-[48px] rounded-btn border border-line px-[12px] text-[15px] text-ink"
          style={{ fontFamily: 'Inter_400Regular' }}
        />
        <Button
          label={t('common.save')}
          size="lg"
          onPress={saveProfile}
          disabled={draftName.trim().length === 0}
        />
      </SheetModal>

      <SheetModal
        visible={addressOpen}
        title={t('profile.addressTitle')}
        onClose={() => setAddressOpen(false)}
      >
        <Text className="font-semibold text-[13px] text-muted">{t('profile.addressLabel')}</Text>
        <TextInput underlineColorAndroid="transparent"
          value={draftAddress}
          onChangeText={setDraftAddress}
          accessibilityLabel={t('checkout.address')}
          placeholder={t('checkout.addressPlaceholder')}
          placeholderTextColor={colors.muted}
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          multiline
          textAlignVertical="top"
          className="mb-[16px] mt-[4px] min-h-[72px] rounded-btn border border-line px-[12px] py-[10px] text-[15px] text-ink"
          style={{ fontFamily: 'Inter_400Regular' }}
        />
        <Button label={t('common.save')} size="lg" onPress={saveAddress} />
      </SheetModal>
    </View>
  );
}
