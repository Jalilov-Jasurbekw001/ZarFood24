import assert from 'node:assert/strict';
import { test } from 'node:test';
import { darkGlass, darkTokens, lightGlass, lightTokens } from './tokens';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a: string, b: string): number {
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [name, tokens] of [['light', lightTokens], ['dark', darkTokens]] as const) {
  test(`Premium ${name}: text and CTA contrast >= 4.5:1`, () => {
    for (const bg of [tokens.cream, tokens.surface]) {
      for (const fg of [tokens.ink, tokens.muted, tokens.brandInk]) {
        assert.ok(contrast(fg, bg) >= 4.5, `${fg} vs ${bg}`);
      }
    }
    assert.ok(contrast(tokens.onBrand, tokens.brand) >= 4.5);
  });
}

test('Premium uses solid, blur-free surfaces in both themes', () => {
  assert.equal(lightGlass.blur, 0);
  assert.equal(darkGlass.blur, 0);
  assert.match(lightGlass.bg, /^#[0-9a-f]{6}$/i);
  assert.match(darkGlass.bg, /^#[0-9a-f]{6}$/i);
});
