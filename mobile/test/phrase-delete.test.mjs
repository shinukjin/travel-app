/** 회화 문장은 확인을 거쳐 지울 수 있다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/screens/PhraseScreen.js', import.meta.url), 'utf8');

test('문장 삭제 버튼은 확인 후 지우고 목록을 다시 읽는다', () => {
  assert.match(src, /accessibilityLabel=\{`\$\{phrase\.ko\} 삭제`\}/);
  assert.match(src, /confirm\('문장 삭제'/);
  assert.match(src, /await api\.deletePhrase\(phrase\.id\);\s+await refresh\(\);/);
  assert.match(src, /삭제하지 못했어요/);
});

test('마지막 문장을 지워 사라진 상황은 전체로 돌아간다', () => {
  assert.match(src, /situations\.includes\(situationFilter\) \? situationFilter : 'ALL'/);
});
