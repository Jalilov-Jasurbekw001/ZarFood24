import type { ReactNode } from 'react';
import { Pressable, type Insets, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  children: ReactNode;
  onPress?: () => void;
  scale?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link';
  hitSlop?: number | Insets;
};

export function PressableScale({
  children,
  onPress,
  scale = 0.98,
  disabled = false,
  style,
  className,
  accessibilityLabel,
  accessibilityRole = 'button',
  hitSlop,
}: Props) {
  const value = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: value.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        value.set(withTiming(scale, { duration: 120 }));
      }}
      onPressOut={() => {
        value.set(withTiming(1, { duration: 120 }));
      }}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={hitSlop}
      className={className}
      style={[animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}
