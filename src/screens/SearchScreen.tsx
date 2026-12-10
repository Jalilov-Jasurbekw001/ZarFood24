import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '../components/PlaceholderScreen';

export function SearchScreen() {
  const { t } = useTranslation();

  return <PlaceholderScreen title={t('nav.search')} />;
}
