import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { festive } from '../../theme/festive';
import { seededRandom } from './festiveRandom';
import { Snowfall } from './Snowfall';

type Star = {
  left: number;
  top: number;
  size: number;
  opacity: number;
  color: string;
  glow: boolean;
};

const STARS: Star[] = (() => {
  const rand = seededRandom(1021);
  return Array.from({ length: 44 }, (_, index) => {
    const gold = index % 11 === 0;
    return {
      left: 2 + rand() * 96,
      top: 2 + rand() * 82,
      size: gold ? 2.6 + rand() * 1.2 : 1.2 + rand() * 1.8,
      opacity: 0.25 + rand() * 0.55,
      color: gold ? festive.gold : index % 4 === 0 ? festive.silver : '#FFFFFF',
      glow: gold,
    };
  });
})();

/**
 * Yangi yil tunda osmoni: chuqur ko'k gradient, oltin/crimson nur,
 * yulduzlar va past intensivlikdagi qor. Tashqi rasm ishlatilmaydi —
 * faqat SVG gradient va View elementlari.
 */
export function NewYearBackdrop({ dark }: { dark: boolean }) {
  const goldOpacity = dark ? 0.26 : 0.18;
  const crimsonOpacity = dark ? 0.24 : 0.16;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <LinearGradient
        colors={[festive.midnight, festive.midnightMid, festive.midnightSoft]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="ny-gold" cx={0.16} cy={0.06} rx={0.72} ry={0.46}>
            <Stop offset="0" stopColor={festive.gold} stopOpacity={goldOpacity} />
            <Stop offset="1" stopColor={festive.gold} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="ny-crimson" cx={0.96} cy={0.88} rx={0.68} ry={0.48}>
            <Stop offset="0" stopColor={festive.crimson} stopOpacity={crimsonOpacity} />
            <Stop offset="1" stopColor={festive.crimson} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="ny-blue" cx={0.5} cy={1.08} rx={0.86} ry={0.42}>
            <Stop offset="0" stopColor="#3B5BDB" stopOpacity={0.2} />
            <Stop offset="1" stopColor="#3B5BDB" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#ny-gold)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#ny-crimson)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#ny-blue)" />
      </Svg>

      {STARS.map((star, index) => (
        <View
          key={index}
          style={[
            styles.star,
            {
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              borderRadius: star.size,
              backgroundColor: star.color,
              opacity: star.opacity,
              shadowColor: festive.gold,
              shadowOpacity: star.glow ? 0.9 : 0,
              shadowRadius: star.glow ? 6 : 0,
            },
          ]}
        />
      ))}

      <Snowfall />
    </View>
  );
}

const styles = StyleSheet.create({
  star: {
    position: 'absolute',
  },
});
