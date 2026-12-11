import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scaleText, textBoxScale, uiScale } from '../src/scale.js';

test('창 폭별 배율', () => {
  assert.deepEqual([320, 384, 399, 400, 416, 599, 600, 704, 933].map(uiScale), [1, 1, 1, 1.08, 1.08, 1.08, 1.2, 1.2, 1.2]);
});

test('글자가 든 칸은 휴대폰 글자 설정(1.3배까지)을 함께 곱한다', () => {
  assert.equal(textBoxScale(384, 1), 1);
  assert.equal(textBoxScale(384, 2), 1.3);
  assert.equal(textBoxScale(704, 1.1), 1.2 * 1.1);
  assert.equal(textBoxScale(384, 0.85), 1);
});

test('글자 크기와 줄 높이만 키운다', () => {
  assert.deepEqual(scaleText({ fontSize: 17, lineHeight: 25, color: 'x' }, 1.2), { fontSize: 20.4, lineHeight: 30, color: 'x' });
});

test('크기를 안 적은 글자는 부모 크기를 물려받도록 그대로 둔다', () => {
  assert.deepEqual(scaleText({ fontWeight: '700' }, 1.2), { fontWeight: '700' });
});
