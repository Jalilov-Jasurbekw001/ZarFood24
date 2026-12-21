import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { festive } from '../../theme/festive';
import { seededRandom } from './festiveRandom';

const COLORS = [festive.gold, festive.goldLight, festive.crimson, festive.silver];
const PIECES = 14;

type Piece = {
  angle: number;
  distance: number;
  size: number;
  color: string;
  delay: number;
  rotate: number;
};

function createPieces(): Piece[] {
  const rand = seededRandom(3101);
  return Array.from({ length: PIECES }, (_, index) => ({
    angle: (index / PIECES) * Math.PI * 2 + rand() * 0.5,
    distance: 52 + rand() * 68,
    size: 4 + rand() * 4,
    color: COLORS[index % COLORS.length],
    delay: rand() * 140,
    rotate: (rand() > 0.5 ? 1 : -1) * (160 + rand() * 240),
  }));
}

function PieceView({ piece, active }: { piece: Piece; active: boolean }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) return;
    progress.set(0);
    progress.set(
      withDelay(piece.delay, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) })),
    );
  }, [active, piece.delay, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.12, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(piece.angle) * piece.distance * p },
        { translateY: Math.sin(piece.angle) * piece.distance * p + p * p * 16 },
        { rotate: `${piece.rotate * p}deg` },
        { scale: 0.6 + p * 0.4 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          left: -piece.size / 2,
          top: -piece.size / 2,
          width: piece.size,
          height: piece.size * 1.5,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

/** Faqat muvaffaqiyatli kirishdan keyin: belgidan tarqaladigan kichik konfetti. */
export function ConfettiBurst({ visible }: { visible: boolean }) {
  const reduceMotion = useReducedMotion();
  const pieces = useMemo(() => createPieces(), []);

  if (!visible || reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={styles.root}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {pieces.map((piece, index) => (
        <PieceView key={index} piece={piece} active={visible} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    // Ota konteyner (badgeWrap) 68x68 — markazi 34,34.
    left: 34,
    top: 34,
    width: 0,
    height: 0,
  },
  piece: {
    position: 'absolute',
    borderRadius: 2,
  },
});
