/** 첫 화면에서 뒤로 가기 — 바로 나가지 않고 묻는다 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('돌아갈 화면이 있으면 그대로 두고, 없을 때만 확인 뒤 종료한다', () => {
  const guard = read('src/components/ExitGuard.js');
  assert.match(guard, /Platform\.OS !== 'android'/);
  assert.match(guard, /navigationRef\.isReady\(\) && navigationRef\.canGoBack\(\)\) return false/);
  assert.match(guard, /confirm\('앱을 나갈까요\?'[\s\S]*BackHandler\.exitApp\(\)[\s\S]*'나가기'/);
});

test('로그인 화면을 포함한 앱 전체에 걸려 있다', () => {
  const app = read('App.js');
  assert.match(app, /<NavigationContainer ref=\{navigationRef\}/);
  assert.match(app, /<ExitGuard navigationRef=\{navigationRef\} \/>/);
});

test('일정 편집 중 뒤로 가기는 종료가 아니라 편집 취소', () => {
  const screen = read('src/screens/TodayScreen.js');
  assert.match(screen, /hardwareBackPress[\s\S]{0,80}editor\.cancel\(\)/);
});
