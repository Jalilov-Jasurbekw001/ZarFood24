import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemeContext } from '../theme/context';
import { lightTokens } from '../theme/tokens';

/** A single opaque layer avoids full-screen SVG overdraw on every stack screen. */
export function AmbientBackground() {
  const color = useContext(ThemeContext)?.colors.cream ?? lightTokens.cream;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }]} />;
}
