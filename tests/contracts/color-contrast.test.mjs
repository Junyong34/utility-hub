import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const WCAG_AA_TEXT_CONTRAST = 4.5;

const css = await readFile(
  new URL('../../app/globals.css', import.meta.url),
  'utf8'
);

function readThemeColors(selector) {
  const block = css.match(new RegExp(`^${selector} \\{([\\s\\S]*?)^\\}`, 'm'));
  assert.ok(block, `${selector} 블록이 없습니다.`);
  return Object.fromEntries(
    [...block[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map(
      ([, name, value]) => [name, value]
    )
  );
}

function luminance(hex) {
  const [red, green, blue] = [1, 3, 5].map(start => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a
  );
  return (lighter + 0.05) / (darker + 0.05);
}

for (const [theme, selector] of [
  ['light', ':root'],
  ['dark', '\\.dark'],
]) {
  for (const surface of ['primary-action', 'primary-action-active']) {
    test(`${surface}_text_meets_wcag_aa_in_${theme}_theme`, () => {
      const colors = readThemeColors(selector);
      const ratio = contrast(colors['on-primary-action'], colors[surface]);

      assert.ok(
        ratio >= WCAG_AA_TEXT_CONTRAST,
        `${theme} ${surface} 대비가 ${ratio.toFixed(2)}:1입니다.`
      );
    });
  }

  for (const surface of [
    'canvas',
    'surface',
    'surface-cream',
    'cream-soft',
    'cream',
    'footer-cream',
  ]) {
    test(`primary_text_meets_wcag_aa_on_${surface}_in_${theme}_theme`, () => {
      const colors = readThemeColors(selector);
      const ratio = contrast(colors['primary-text'], colors[surface]);

      assert.ok(
        ratio >= WCAG_AA_TEXT_CONTRAST,
        `${theme} ${surface} 위 글자 대비가 ${ratio.toFixed(2)}:1입니다.`
      );
    });
  }
}
