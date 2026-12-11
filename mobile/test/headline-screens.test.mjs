/** 준비물·긴급·지출·기록은 티켓·회화와 같은 형식 — 큰 문장 + 그림, 티켓 카드 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

const SCREENS = [
  ['screens/PackingScreen.js', 'SuitcaseArt'],
  ['screens/EmergencyScreen.js', 'KitArt'],
  ['screens/ExpenseScreen.js', 'FanArt'],
  ['screens/MemoScreen.js', 'FanArt'],
  ['screens/MemoriesScreen.js', 'FanArt'],
  ['screens/ExchangeScreen.js', 'FanArt'],
  ['screens/MoreScreen.js', 'FanArt']
];

for (const [file, art] of SCREENS) {
  test(`${file} 는 큰 문장 상단과 티켓 카드`, () => {
    const src = read(file);
    assert.match(src, /<HeadlineHeader/);
    assert.match(src, new RegExp(`<${art}`));
    assert.match(src, /<TicketCard/);
    assert.doesNotMatch(src, /<TripLabel/);
    assert.doesNotMatch(src, /<StackPage[^>]*title=/);
  });
}

test('공용 상단은 머리글로 읽히고, 카드는 아래 칸 없이도 쓸 수 있다', () => {
  assert.match(read('components/HeadlineHeader.js'), /accessibilityRole="header"/);
  assert.match(read('components/TicketCard.js'), /\{bottom \? \(/);
  assert.match(read('screens/RecordScreen.js'), /<BackHeader \/>/);
});

test('긴급 연락처는 전화 버튼에 글자가 있고 삭제는 확인을 거친다', () => {
  const src = read('screens/EmergencyScreen.js');
  assert.match(src, /전화 걸기<\/Text>/);
  assert.match(src, /confirm\(/);
});

test('환율 갱신·직접 입력은 글자 버튼, 더보기는 모든 메뉴를 보여 준다', () => {
  const fx = read('screens/ExchangeScreen.js');
  assert.match(fx, /'지금 갱신'/);
  assert.match(fx, /label="직접 입력"/);
  const more = read('screens/MoreScreen.js');
  assert.match(more, /MORE_ITEMS\.filter/);
  assert.match(more, /!NOW\.includes\(item\.route\)/);
});
