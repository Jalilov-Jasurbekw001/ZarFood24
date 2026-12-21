import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import type { AuthMotion } from './useAuthMotion';

type Props = {
  motion: AuthMotion;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Yangi yil login kartasi: tungi shisha (glassmorphism), oltin chegara,
 * yuqori chiziqda nozik oltin yorug'lik va xatoda silkinish.
 */
export function LoginCard({ motion, children, style }: Props) {
  return (
    <Animated.View style={[styles.wrap, motion.shakeStyle]}>
      <View className="overflow-hidden p-[20px]" style={[styles.card, style]}>
        <View pointerEvents="none" style={styles.topLine} />
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 20,
  },
  card: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.26)',
    backgroundColor: 'rgba(10, 18, 44, 0.72)',
    shadowColor: '#02040C',
    shadowOpacity: 0.55,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 18 },
    elevation: 14,
  },
  topLine: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1,
    backgroundColor: 'rgba(255, 231, 163, 0.55)',
  },
});
