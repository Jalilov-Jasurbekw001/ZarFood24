import { StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useContext } from 'react';

import { ThemeContext } from '../theme/context';
import { lightGlass } from '../theme/tokens';

/**
 * Butun ilova orqasidagi gradient fon — mockup (design/foodoku-dark-glass.png)
 * dagi `.mesh` qatlamining aynan o'zi, SVG radial gradientlar bilan:
 *
 *   1. asosiy 165° gradient: #0B1020 -> #0F172A (46%) -> #080B12
 *   2. issiq orange glow   — 12% 4%  (58% x 42%)
 *   3. violet glow         — 92% 18% (52% x 38%)
 *   4. yumshoq orange glow — 50% 108% (80% x 45%)
 *
 * SVG ishlatilgani uchun so'nish haqiqiy radial — chetlarida ko'rinadigan
 * doira chegarasi yo'q va qurilma kengligidan qat'i nazar bir xil ko'rinadi.
 */
export function AmbientBackground() {
  // Siklni uzish uchun contextdan to'g'ridan-to'g'ri o'qiymiz (useTheme
  // ThemeContext.tsx'da, u esa buni import qiladi). Provider tashqarisida
  // fallback — lightGlass (boshlang'ich paint).
  const glass = useContext(ThemeContext)?.glass ?? lightGlass;

  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <SvgLinearGradient id="ambient-base" x1="0.37" y1="0" x2="0.63" y2="1">
          <Stop offset="0" stopColor={glass.ambient[0]} />
          <Stop offset="0.46" stopColor={glass.ambient[1]} />
          <Stop offset="1" stopColor={glass.ambient[2]} />
        </SvgLinearGradient>

        <RadialGradient id="ambient-warm" cx={0.12} cy={0.04} rx={0.58} ry={0.42}>
          <Stop offset="0" stopColor={glass.glowWarm} />
          <Stop offset="0.62" stopColor={glass.glowWarm} stopOpacity={0} />
        </RadialGradient>

        <RadialGradient id="ambient-cool" cx={0.92} cy={0.18} rx={0.52} ry={0.38}>
          <Stop offset="0" stopColor={glass.glowCool} />
          <Stop offset="0.64" stopColor={glass.glowCool} stopOpacity={0} />
        </RadialGradient>

        <RadialGradient id="ambient-soft" cx={0.5} cy={1.08} rx={0.8} ry={0.45}>
          <Stop offset="0" stopColor={glass.glowSoft} />
          <Stop offset="0.62" stopColor={glass.glowSoft} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambient-base)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambient-warm)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambient-cool)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambient-soft)" />
    </Svg>
  );
}
