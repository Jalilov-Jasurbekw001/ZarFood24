export type NotificationKind = 'order' | 'promo' | 'new';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  titleKey: string;
  bodyKey: string;
  timeKey: string;
};

/**
 * Bildirishnomalar ro'yxati (demo). Matnlar i18n kalitlari orqali
 * o'zbekcha/ruscha ko'rsatiladi.
 */
export const NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-order',
    kind: 'order',
    titleKey: 'notifications.items.orderTitle',
    bodyKey: 'notifications.items.orderBody',
    timeKey: 'notifications.time.min5',
  },
  {
    id: 'n-promo',
    kind: 'promo',
    titleKey: 'notifications.items.promoTitle',
    bodyKey: 'notifications.items.promoBody',
    timeKey: 'notifications.time.hour1',
  },
  {
    id: 'n-new',
    kind: 'new',
    titleKey: 'notifications.items.newTitle',
    bodyKey: 'notifications.items.newBody',
    timeKey: 'notifications.time.yesterday',
  },
];
