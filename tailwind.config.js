module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: 'var(--color-cream)',
        surface: 'var(--color-surface)',
        sunken: 'var(--color-sunken)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted)',
        line: 'var(--color-line)',
        brand: {
          DEFAULT: 'var(--color-brand)',
          soft: 'var(--color-brand-soft)',
          ink: 'var(--color-brand-ink)',
          deep: 'var(--color-brand-deep)',
        },
        good: { DEFAULT: 'var(--color-good)', soft: 'var(--color-good-soft)' },
        bad: { DEFAULT: 'var(--color-bad)', soft: 'var(--color-bad-soft)' },
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700SemiBold'],
      },
      borderRadius: { card: 16, btn: 12, sheet: 24, pill: 999 },
      spacing: { 18: 72 },
    },
  },
};