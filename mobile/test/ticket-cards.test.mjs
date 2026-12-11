/** 티켓·회화 화면은 일정 화면과 같은 티켓 모양을 쓴다 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('티켓과 회화의 항목은 뜯는 선이 있는 티켓 카드', () => {
  assert.match(read('components/TicketCard.js'), /export function TicketCard/);
  assert.match(read('components/TicketCard.js'), /export function EmptyCard/);
  for (const f of ['screens/VoucherScreen.js', 'screens/PhraseScreen.js']) {
    const src = read(f);
    assert.match(src, /<TicketCard/, f);
    assert.match(src, /<EmptyCard/, f);
    assert.doesNotMatch(src, /paddingVertical: space\.lg, borderBottomWidth: 1/, f);
  }
});

test('티켓 분류는 날짜 낱장과 같은 모양의 칸 (이름과 개수)', () => {
  const src = read('screens/VoucherScreen.js');
  assert.match(src, /function KindTabs/);
  assert.match(src, /accessibilityState=\{\{ selected: on \}\}/);
});

test('티켓 상단은 상자 없이 큰 문장과 겹친 티켓 그림 — 티켓 화면 전용', () => {
  const header = read('components/voucher/VoucherHeader.js');
  assert.match(header, /accessibilityRole="header"/);
  assert.match(header, /담아 뒀어요/);
  assert.match(header, /rotate: '-12deg'/);
  assert.doesNotMatch(header, /rotate: '45deg'/);
  assert.match(read('screens/VoucherScreen.js'), /<VoucherHeader trip=\{trip\} count=\{vouchers\.length\} \/>/);
});

test('회화 상단은 티켓 화면과 같은 형식 — 큰 문장과 말풍선 그림', () => {
  const header = read('components/phrase/PhraseHeader.js');
  assert.match(header, /accessibilityRole="header"/);
  assert.match(header, /문장 \$\{count\}개를\\n담아 뒀어요/);
  assert.match(header, /¡Hola!/);
  assert.match(header, /textScale/);
  const screen = read('screens/PhraseScreen.js');
  assert.match(screen, /<PhraseHeader trip=\{trip\} count=\{phrases\.length\} \/>/);
  assert.doesNotMatch(screen, /title="회화"|<TripLabel/);
});

test('앱 색은 원래 값 그대로', () => {
  const theme = read('theme.js');
  for (const hex of ["ink: '#16263C'", "cobalt: '#1C4DA8'", "ticket: '#F2B33D'", "next: '#FFE29A'", "soft: '#EEF2FA'"]) {
    assert.ok(theme.includes(hex), hex);
  }
});
