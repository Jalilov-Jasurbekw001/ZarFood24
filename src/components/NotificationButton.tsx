import { useTranslation } from 'react-i18next';

import { HeaderActionButton } from './HeaderActionButton';

type Props = {
  count: number;
  onPress?: () => void;
};

export function NotificationButton({ count, onPress }: Props) {
  const { t } = useTranslation();
  return (
    <HeaderActionButton
      kind="notifications"
      count={count}
      label={t('home.notifications')}
      onPress={onPress}
    />
  );
}
