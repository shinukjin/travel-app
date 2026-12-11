/** 지도 화면 컨트롤 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('나침반이 상태 표시줄과 왼쪽 버튼에 겹치지 않게 지도 여백을 준다', () => {
  // 좌우를 같게 두어야 지도 가운데가 옆으로 밀리지 않는다
  assert.match(read('screens/MapScreen.native.js'), /mapPadding=\{\{ top: controlTop, right: 64, bottom: 0, left: 64 \}\}/);
  assert.match(read('components/ExploreMap.native.js'), /mapPadding=\{\{ top: inset \? belowChips\(safe\.top\) : 0, right: 64, bottom: 0, left: 64 \}\}/);
});

test('전체 지도(확장) 버튼은 없다', () => {
  for (const f of ['screens/MapScreen.native.js', 'screens/MapScreen.web.js']) {
    assert.doesNotMatch(read(f), /'expand'|전체 지도|styles\.fab/, f);
  }
});

test('지도 목록의 길찾기 아이콘은 일정 화면과 같은 주황 아이콘', () => {
  const list = read('components/MapStopList.js');
  assert.match(list, /<Icon name="navigate" size=\{22\} color=\{colors\.route\} \/>/);
  assert.match(list, /go: \{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' \}/);
});
