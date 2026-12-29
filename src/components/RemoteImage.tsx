import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import type { ImageStyle, StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

type Props = {
  uri: string;
  style?: StyleProp<ViewStyle | ImageStyle>;
  iconSize?: number;
  transition?: number;
};

/** expo-image + xato bo'lsa sunken fon va restaurant ikonkasi. */
export const RemoteImage = memo(function RemoteImage({ uri, style, iconSize = 22, transition = 150 }: Props) {
  const { colors } = useTheme();
  // Xato bo'lgan manzil saqlanadi: `uri` o'zgarsa xato holati o'zi tiklanadi.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const failed = failedUri === uri;

  if (failed || !uri) {
    return (
      <View
        style={[style as StyleProp<ViewStyle>, { backgroundColor: colors.sunken }]}
        className="items-center justify-center"
      >
        <Ionicons name="restaurant-outline" size={iconSize} color={colors.muted} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style as StyleProp<ImageStyle>}
      contentFit="cover"
      cachePolicy="disk"
      recyclingKey={uri}
      transition={transition}
      onError={() => setFailedUri(uri)}
    />
  );
});
