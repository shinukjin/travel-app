import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TAB_ROUTES, STACK_ROUTES, MORE_ITEMS } from '../src/tools.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('탭과 더보기 순서', () => {
  assert.deepEqual(Object.values(TAB_ROUTES), ['일정', '지도', '티켓', '회화', '더보기']);
  assert.deepEqual(MORE_ITEMS.map((i) => i.label), ['환율', '긴급', '지출', '기록', '준비물', '공유', '여행 관리·설정']);
  for (const item of MORE_ITEMS) assert.ok(Object.values(STACK_ROUTES).includes(item.route), item.label);
});

test('새 여행 저장 후에는 탭을 새로 쌓지 않는다', () => {
  const src = read('src/screens/SettingsScreen.js');
  assert.doesNotMatch(src, /navigate\('Tabs'/);
  assert.match(src, /popTo\('Tabs'/);
});

test('긴급 연락처 삭제는 확인을 거친다', () => {
  assert.match(read('src/screens/EmergencyScreen.js'), /confirm\(/);
});

test('지도 목록: 날짜 이동에 이름이 있고, 일정 없는 날은 한 줄로 알린다', () => {
  const read = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
  for (const file of ['MapSheet.native.js', 'MapSheet.web.js']) {
    assert.match(read(file), /accessibilityLabel="이전 날"/, file);
    assert.match(read(file), /accessibilityLabel="다음 날"/, file);
    assert.doesNotMatch(read(file), /위아래로 당겨/, file);
  }
  assert.match(read('MapStopList.js'), /이 날은 일정이 없어요/);
});

test('지도 위 분류 칩은 전환 버튼 아래, 지도 버튼은 칩 아래에 놓인다', async () => {
  const { chipsTop, belowChips } = await import('../src/components/mapSheetSnap.js');
  for (const inset of [0, 24, 48]) {
    const switchBottom = Math.max(inset, 8) + 8 + 50;
    assert.ok(chipsTop(inset) >= switchBottom, `칩 ${inset}`);
    assert.ok(belowChips(inset) >= chipsTop(inset) + 48, `버튼 ${inset}`);
  }
});

test('쓰지 않는 컴포넌트와 일러스트는 남기지 않는다', () => {
  for (const file of ['HeroArt', 'MoreMenuOverlay', 'ToolGrid', 'ToolStrip', 'MapSelectionBar']) {
    assert.ok(!existsSync(new URL(`../src/components/${file}.js`, import.meta.url)), file);
  }
  assert.ok(!existsSync(new URL('../assets/hero-sky.png', import.meta.url)), 'hero-sky.png');
});

test('저장해 둔 여행이 있으면 서버 응답을 기다리지 않고 시작한다', () => {
  const src = read('src/GuideContext.js');
  const early = src.indexOf('if (cached.trips.length > 0) setLoading(false);');
  assert.ok(early >= 0 && early < src.indexOf('await refreshGuideCache()'));
});

test('모든 하단 탭에 아이콘이 있다', async () => {
  const { MAIN_TAB_ICONS } = await import('../src/tabNav.js');
  assert.deepEqual(Object.keys(MAIN_TAB_ICONS), Object.values(TAB_ROUTES));
});
