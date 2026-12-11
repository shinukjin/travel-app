import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colors, type, radius, contentPad, TAB_BAR_BASE } from '../src/theme.js';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test('글씨 조합은 4.5:1 이상', () => {
  for (const [fg, bg] of [
    ['ink', 'bg'], ['ink', 'next'], ['sub', 'bg'], ['sub', 'soft'], ['sub', 'next'],
    ['cobalt', 'bg'], ['cobalt', 'soft'], ['onAccent', 'cobalt'], ['danger', 'dangerSoft'], ['success', 'bg']
  ]) {
    assert.ok(ratio(colors[fg], colors[bg]) >= 4.5, `${fg} on ${bg}`);
  }
  assert.ok(ratio(colors.control, colors.bg) >= 3, 'control on bg');
});

test('옛 이름은 새 값', () => {
  assert.equal(colors.muted, colors.sub);
  assert.equal(colors.faint, colors.sub);
  assert.equal(colors.accent, colors.cobalt);
});

test('글자 크기와 모서리 단계', () => {
  assert.deepEqual(
    ['caption', 'meta', 'body', 'section', 'title', 'big'].map((k) => type[k].fontSize),
    [13, 15, 17, 20, 26, 34]
  );
  assert.deepEqual([radius.input, radius.button, radius.block, radius.sheet], [12, 14, 16, 20]);
});

test('탭바 없는 화면은 아래 여백에서 탭바 높이를 뺀다', () => {
  const withBar = contentPad(10, 0, 20).paddingBottom;
  const without = contentPad(10, 0, 20, false).paddingBottom;
  assert.equal(withBar - without, TAB_BAR_BASE);
});
