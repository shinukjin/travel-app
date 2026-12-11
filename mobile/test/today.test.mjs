import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as t from '../src/today.js';

const trip = { startDate: '2027-02-03', endDate: '2027-02-14' };

test('현지 날짜 (UTC 가 아니다)', () => assert.equal(t.localDate(new Date(2027, 1, 5, 0, 30)), '2027-02-05'));

test('여행 시기', () => {
  assert.equal(t.tripPhase(null, '2027-02-05'), 'none');
  assert.deepEqual(
    ['2027-02-02', '2027-02-03', '2027-02-14', '2027-02-15'].map((d) => t.tripPhase(trip, d)),
    ['before', 'during', 'during', 'after']
  );
  assert.equal(t.tripPhase({}, '2027-02-05'), 'before');
  assert.equal(t.daysUntil(trip, '2026-12-11'), 54);
});

test('상단 첫 줄 상태 — 보는 날이 아니라 오늘 기준', () => {
  assert.equal(t.tripStatus(trip, '2027-01-04'), 'D-30');
  assert.equal(t.tripStatus(trip, '2027-02-03'), '1일째');
  assert.equal(t.tripStatus(trip, '2027-02-04'), '2일째');
  assert.equal(t.tripStatus(trip, '2027-02-15'), '완료');
  assert.equal(t.tripStatus({}, '2027-02-05'), null);
});

test('처음 선택되는 날', () => {
  const days = [{ id: 1, date: '2027-02-03' }, { id: 2, date: '2027-02-04' }];
  assert.equal(t.pickDay(days, null, '2027-02-04', 'during').id, 2);
  assert.equal(t.pickDay(days, null, '2027-03-01', 'after').id, 1);
  assert.equal(t.pickDay(days, 1, '2027-02-04', 'during').id, 1);
  assert.equal(t.pickDay(days, 99, '2027-02-04', 'during').id, 2);
  assert.equal(t.pickDay([], null, '2027-02-04', 'during'), null);
});

test('다음 일정 — 시각이 없거나 뒤섞여도 가장 이른 남은 일정', () => {
  const items = [
    { id: 1, startTime: '15:00:00' },
    { id: 2, startTime: null },
    { id: 3, startTime: '10:00' },
    { id: 4, startTime: '08:00' }
  ];
  assert.deepEqual(t.nextStop(items, '09:12'), { item: items[2], minutes: 48 });
  assert.equal(t.nextStop(items, '10:00').minutes, 0);
  assert.equal(t.nextStop(items, '15:01'), null);
  assert.equal(t.nextStop([], '09:00'), null);
  assert.equal(t.isPast(items[3], '09:12'), true);
  assert.equal(t.isPast(items[1], '09:12'), false);
  assert.deepEqual([0, 48, 120, 130].map(t.countdownLabel), ['지금', '48분 뒤', '2시간 뒤', '2시간 10분 뒤']);
});

test('현지 시각은 이름이 아니라 현재 시각으로 고른다', () => {
  const zones = [{ name: '포르투갈', time: '09:12' }, { name: '스페인', time: '10:12' }];
  assert.deepEqual(t.pickClocks(zones, '10:12', 'during'), [zones[1]]);
  assert.deepEqual(t.pickClocks(zones, '18:12', 'during'), zones);
  assert.deepEqual(t.pickClocks(zones, '10:12', 'before'), zones);
  assert.deepEqual(t.pickClocks(zones, '10:12', 'after'), []);
  assert.equal(t.pickClocks([...zones, { name: '영국', time: '09:12' }], '18:00', 'during').length, 2);
});

test('환율 줄 — 저장한 적 없거나 원화면 숨긴다', () => {
  const base = { code: 'EUR', name: '유로', krw: 1490.4, updatedAt: '2027-02-04' };
  assert.equal(t.rateLine(base), '1유로 1,490원');
  assert.equal(t.rateLine({ ...base, code: 'JPY', name: '엔', krw: 9.2 }), '100엔 920원');
  assert.equal(t.rateLine({ ...base, updatedAt: null }), null);
  assert.equal(t.rateLine({ ...base, code: 'KRW' }), null);
  assert.equal(t.rateLine({ ...base, krw: null }), null);
});

test('다음 일정 자동 스크롤 — 가려진 만큼만, 상단을 되도록 남긴다', () => {
  assert.equal(t.revealOffset(450, 590, 140), 0);
  assert.equal(t.revealOffset(500, 590, 140), 50);
  assert.equal(t.revealOffset(900, 590, 140), 450);
});

const jan = { title: '스페인·포르투갈 신혼여행', startDate: '2027-01-10', endDate: '2027-01-16' };

test('상단 제목은 입력한 여행 이름 그대로', () => {
  assert.match(readFileSync(new URL('../src/screens/TodayScreen.js', import.meta.url), 'utf8'), /title=\{trip\.title\}/);
  assert.equal(t.headline, undefined);
});

test('티켓 — 여행 전: 날짜와 박수, 남은 날', () => {
  assert.deepEqual(t.ticketInfo(jan, '2026-12-11', { countries: '스페인·포르투갈', clocks: '', rate: null }), {
    stubLabel: '출발까지',
    stubValue: 'D-30',
    line1: '1.10 (일) – 1.16 (토)',
    line2: '6박 7일 · 스페인·포르투갈'
  });
});

test('티켓 — 여행 중: 현지 시각과 환율, 없으면 날짜', () => {
  const during = t.ticketInfo(jan, '2027-01-11', { countries: '스페인', clocks: '스페인 07:32', rate: '1유로 1,576원' });
  assert.deepEqual(during, { stubLabel: '여행', stubValue: '2일째', line1: '스페인 07:32', line2: '1유로 1,576원' });
  const bare = t.ticketInfo(jan, '2027-01-11', { countries: '스페인', clocks: '', rate: null });
  assert.equal(bare.line1, '1.10 (일) – 1.16 (토)');
  assert.equal(bare.line2, '6박 7일 · 스페인');
});

test('티켓 — 기간이 없는 여행', () => {
  assert.deepEqual(t.ticketInfo({ title: 'x' }, '2027-01-11', { countries: '', clocks: '', rate: null }), {
    stubLabel: '',
    stubValue: null,
    line1: '여행 기간이 아직 없어요',
    line2: ''
  });
});
