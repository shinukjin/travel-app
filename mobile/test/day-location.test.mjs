/** 날짜별 나라·도시 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanLocation, dayPlaceLabel, dayTrip, destinationLabel, tripDates } from '../src/dayLocation.js';
import { ticketInfo } from '../src/today.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const trip = { title: '신혼여행', country: 'ES,PT', destination: '마드리드', startDate: '2027-02-03', endDate: '2027-02-10' };

test('저장 값 정리 — 나라 없이 도시만 두지 않는다', () => {
  assert.deepEqual(cleanLocation({ country: 'pt', city: ' 리스본 ' }), { country: 'PT', city: '리스본' });
  assert.deepEqual(cleanLocation({ country: '', city: '리스본' }), { country: '', city: '' });
  assert.equal(cleanLocation({ country: 'PT', city: 'a'.repeat(100) }).city.length, 80);
});

test('그날 나라가 있으면 그 나라를 따르고, 없으면 여행 전체', () => {
  assert.equal(dayTrip(trip, { country: 'PT' }).country, 'PT');
  assert.equal(dayTrip(trip, { country: '' }), trip);
  assert.equal(dayTrip(trip, null), trip);
  assert.equal(dayPlaceLabel({ country: 'PT', city: '리스본' }), '포르투갈 · 리스본');
  assert.equal(dayPlaceLabel({ country: 'PT', city: '' }), '포르투갈');
  assert.equal(dayPlaceLabel({}), '');
});

test('티켓 도착지: 그날 도시, 나라, 여행 목적지 순', () => {
  assert.equal(destinationLabel(trip, { country: 'PT', city: '포르투' }, '스페인'), '포르투');
  assert.equal(destinationLabel(trip, { country: 'PT' }, '스페인'), '포르투갈');
  assert.equal(destinationLabel(trip, {}, '스페인'), '마드리드');
});

test('출발 전에도 날짜에 나라를 골랐으면 현지 시각·환율을 보여 준다', () => {
  const opts = { countries: '스페인 · 포르투갈', clocks: '포르투갈 03:00', rate: '1유로 1,500원' };
  assert.equal(ticketInfo(trip, '2027-01-01', { ...opts, here: true }).line1, '포르투갈 03:00');
  assert.equal(ticketInfo(trip, '2027-01-01', { ...opts, here: true }).line2, '1유로 1,500원');
  assert.match(ticketInfo(trip, '2027-01-01', opts).line1, /2\.3/);
  assert.match(ticketInfo(trip, '2027-03-01', { ...opts, here: true }).line1, /2\.3/);
});

test('DB: 날짜에 나라·도시 칸이 있고, 칸이 없어도 일정 읽기는 깨지지 않는다', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/0009_day_location.sql', import.meta.url), 'utf8');
  assert.match(sql, /add column if not exists country/);
  assert.match(sql, /add column if not exists city/);
  for (const f of ['../src/supabaseApi.js', '../../web/src/supabaseApi.js']) {
    const api = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.match(api, /'\*, schedule_items\(/);
    assert.match(api, /setLocation: async/);
  }
});

test('장소 추가와 계획 공유가 날짜의 나라·도시를 이어받는다', () => {
  assert.match(read('src/components/schedule/useScheduleDraft.js'), /focusCountry: day\?\.country/);
  assert.match(read('src/components/PlacePicker.js'), /focusCountry \|\| withData/);
  assert.match(read('src/planTransfer.js'), /country: day\.country/);
  assert.match(read('src/planTransfer.js'), /api\.setDayLocation\(/);
});

test('여행 등록·수정: 기간의 날짜 목록 — 잘못된 값이면 비고, 너무 길면 60일까지', () => {
  assert.deepEqual(tripDates('2027-02-27', '2027-03-01'), [
    { date: '2027-02-27', dayIndex: 1 },
    { date: '2027-02-28', dayIndex: 2 },
    { date: '2027-03-01', dayIndex: 3 }
  ]);
  assert.deepEqual(tripDates('2027-02-03', '2027-02-01'), []);
  assert.deepEqual(tripDates('2027-02', '2027-02-05'), []);
  assert.equal(tripDates('2027-01-01', '2028-01-01').length, 60);
});

test('여행 등록·수정 화면에서 날짜별 나라를 고르고, 고친 날만 저장한다', () => {
  const screen = read('src/screens/SettingsScreen.js');
  assert.match(screen, /<DayLocationField/);
  assert.match(screen, /api\.setDayLocation\(/);
  // 위치 저장이 실패해도 여행은 저장됐으므로 다시 만들게 하지 않는다
  assert.match(screen, /날짜별 위치는 저장하지 못했어요/);
  assert.match(read('src/components/trip/DayLocationField.js'), /<DayLocationSheet/);
});
