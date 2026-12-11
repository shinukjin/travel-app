import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isAnonymousDataRequest, offlineSession, sessionAfterCheck, sessionAfterEvent } from '../src/offlineAuth.js';

const user = { id: 'u1', email: 'a@b.c' };
const saved = { user, offline: true };
const real = { user, access_token: 't' };

test('저장된 로그인이 있으면 그 사람으로 연다', () => {
  assert.deepEqual(offlineSession(JSON.stringify({ user, expires_at: 1 })), saved);
});

test('저장된 값이 없거나 깨졌으면 열지 않는다', () => {
  for (const raw of [null, '', '{', '{}', JSON.stringify({ user: {} })]) assert.equal(offlineSession(raw), null);
});

test('연결 실패일 때만 저장된 로그인을 유지한다', () => {
  const offline = { name: 'AuthRetryableFetchError' };
  assert.equal(sessionAfterCheck({ session: null, error: offline }, saved), saved);
  assert.equal(sessionAfterCheck({ session: null, error: offline }, null), null);
  assert.equal(sessionAfterCheck({ session: null, error: { name: 'AuthApiError' } }, saved), null);
  assert.equal(sessionAfterCheck({ session: null, error: null }, saved), null);
  assert.equal(sessionAfterCheck({ session: real, error: null }, saved), real);
});

test('로그아웃 알림만 로그인 화면으로 보낸다', () => {
  assert.equal(sessionAfterEvent('INITIAL_SESSION', null), undefined);
  assert.equal(sessionAfterEvent('SIGNED_OUT', null), null);
  assert.equal(sessionAfterEvent('TOKEN_REFRESHED', real), real);
});

test('로그인 토큰 없는 데이터 요청을 가려낸다', () => {
  const rest = 'https://x.supabase.co/rest/v1/trips?select=*';
  assert.equal(isAnonymousDataRequest(rest, 'Bearer anon', 'anon'), true);
  assert.equal(isAnonymousDataRequest(rest, null, 'anon'), true);
  assert.equal(isAnonymousDataRequest(rest, 'Bearer user-token', 'anon'), false);
  assert.equal(isAnonymousDataRequest('https://x.supabase.co/auth/v1/token', 'Bearer anon', 'anon'), false);
});

test('앱이 위 규칙을 실제로 쓴다', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const auth = read('AuthContext.js');
  for (const name of ['offlineSession(', 'sessionAfterCheck(', 'sessionAfterEvent(']) assert.ok(auth.includes(name), name);
  assert.match(read('supabase.js'), /global:\s*\{\s*fetch:/);
});

// 장소 추가는 2026-12-11 요청으로 위쪽에 둔다 (add-buttons.test.mjs)
test('오늘 화면의 버튼은 하단에 고정한다', () => {
  const today = readFileSync(new URL('../src/screens/TodayScreen.js', import.meta.url), 'utf8');
  assert.match(today, /footer=\{/);
});
