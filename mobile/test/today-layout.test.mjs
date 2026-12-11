/** 일정 화면 상단: 티켓 + 미니 티켓 날짜 (2026-12-11 선택안) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const url = (f) => new URL(`../${f}`, import.meta.url);
const read = (f) => readFileSync(url(f), 'utf8');

test('수정 버튼은 긴급 버튼 바로 앞에 있다', () => {
  const header = read('src/components/today/TodayHeader.js');
  const edit = header.indexOf('accessibilityLabel="일정 편집"');
  const sos = header.indexOf('accessibilityLabel="긴급"');
  assert.ok(edit > 0 && sos > edit);
});

test('준비물과 선택한 날 줄은 일정 화면에 없다', () => {
  assert.doesNotMatch(read('src/screens/TodayScreen.js'), /준비물|DayRow|STACK_ROUTES\.packing/);
  assert.equal(existsSync(url('src/components/today/DayRow.js')), false);
});

test('날짜는 DAY 낱장, 상단 티켓은 무늬 없는 단색', () => {
  assert.match(read('src/components/today/DayStrip.js'), /DAY \$\{d\.dayIndex\}/);
  assert.doesNotMatch(read('src/components/today/TripTicket.js'), /Image|resizeMode/);
  for (const f of ['tile', 'frieze']) assert.equal(existsSync(url(`assets/${f}.png`)), false);
});

test('지출 합계는 티켓 안에, 입력은 일별 지출 화면으로 — 하단 지출 줄은 없다', () => {
  const screen = read('src/screens/TodayScreen.js');
  assert.doesNotMatch(screen, /ExpenseRow|ExpenseSheet/);
  assert.equal(existsSync(url('src/components/expense/ExpenseRow.js')), false);
  assert.match(screen, /<TripTicket[\s\S]*money=\{money\}/);
  // 돈 버튼은 머리줄의 수정과 긴급 사이, 초록 지폐 아이콘
  assert.match(screen, /<TodayHeader[\s\S]*onExpense=\{day \? \(\) => goExpense\(\{ view: 'day', date: day\.date \}\) : undefined\}/);
  const header = read('src/components/today/TodayHeader.js');
  const edit = header.indexOf('accessibilityLabel="일정 편집"');
  const cash = header.indexOf('<Icon name="cash" size={22} color={colors.success} />');
  assert.ok(edit > 0 && cash > edit && header.indexOf('accessibilityLabel="긴급"') > cash);
  assert.doesNotMatch(read('src/components/today/TripTicket.js'), /cash|onExpense/);
  assert.doesNotMatch(read('src/components/today/DayPlaceRow.js'), /지출|onExpense/);
  assert.match(read('src/components/today/TripTicket.js'), /총 쓴 돈/);
});

test('머리줄 아이콘은 동그란 바탕 없이 붙여 둔다 (누르는 영역 폭 40, 높이 48)', () => {
  const header = read('src/components/today/TodayHeader.js');
  assert.doesNotMatch(header, /borderRadius|dangerSoft|backgroundColor/);
  assert.match(header, /const box = \{ width: 40 \* scale, height: TOUCH \* scale \};/);
  assert.match(header, /<View style=\{styles\.actions\}>/);
});

test('일정 줄의 길찾기 아이콘은 눈에 띄는 주황 채움 아이콘', () => {
  assert.match(read('src/components/today/Timeline.js'), /<Icon name="navigate" size=\{22\} color=\{colors\.route\} \/>/);
  assert.match(read('src/theme.js'), /route: '#D9480F'/);
});
