/** 추가 버튼은 어느 화면에서나 하단 고정 줄(ActionBar)의 오른쪽에 둔다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('공통 ActionBar 가 있다', () => {
  assert.match(read('ui.js'), /export function ActionBar/);
  assert.match(read('components/StackPage.js'), /footer=\{footer\}/);
});

for (const [file, label] of [
  ['screens/VoucherScreen.js', '티켓 추가'],
  ['screens/PhraseScreen.js', '문장 추가'],
  ['screens/PackingScreen.js', '준비물 추가'],
  ['screens/EmergencyScreen.js', '항목 추가'],
  ['screens/SettingsScreen.js', '새 여행'],
  ['screens/MemoriesScreen.js', '촬영'],
  ['screens/ExpenseScreen.js', '지출 적기']
]) {
  test(`${file}: '${label}' 은 하단 고정 줄에 있다`, () => {
    const src = read(file);
    assert.match(src, new RegExp(`<ActionBar[^>]*addLabel="${label}"`));
    assert.match(src, /footer=\{/);
    assert.doesNotMatch(src, new RegExp(`<Button label="(첫 )?${label}`));
    assert.doesNotMatch(src, new RegExp(`actionLabel="${label}"`));
  });
}

// 오늘 화면의 장소 추가·시간순 정렬은 하단이 아니라 위쪽에 둔다 (2026-12-11 사용자 요청)
test('일정 편집: 장소 추가·시간순 정렬은 목록 위에 같은 모양·같은 폭으로 붙어 있다', () => {
  const editor = read('components/schedule/ScheduleEditor.js');
  const list = editor.indexOf('draft.map(');
  for (const label of ['시간순 정렬', '장소 추가']) {
    const at = editor.search(new RegExp(`<View style=\\{styles\\.tool\\}>\\s*<Button label="${label}"[^>]*variant="secondary"`));
    assert.ok(at > 0 && at < list, label);
  }
  assert.doesNotMatch(editor, /<ActionBar/);
  assert.doesNotMatch(read('screens/TodayScreen.js'), /editFooter|시간순 정렬/);
});

test('빈 날: 가운데 카드에 안내와 꽉 찬 폭의 장소 추가', () => {
  const src = read('screens/TodayScreen.js');
  assert.match(src, /<EmptyDay /);
  assert.doesNotMatch(src, /addLabel="장소 추가"/);
  const blocks = read('components/today/PhaseBlocks.js');
  assert.match(blocks, /export function EmptyDay/);
  assert.match(blocks, /<View style=\{styles\.emptyButton\}>\s*<Button label="장소 추가"/);
  assert.match(blocks, /emptyButton: \{ alignSelf: 'stretch'/);
});
