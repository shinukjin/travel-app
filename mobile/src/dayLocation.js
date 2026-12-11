/** 날짜별 나라·도시. 화면 상태에 기대지 않아 node 로 바로 검사한다 */
import { countryLabel, firstCountry } from './countries.js';

/** 저장할 값 정리. 나라 없이 도시만 두지 않는다 */
export function cleanLocation({ country, city } = {}) {
  const code = firstCountry(country);
  return { country: code, city: code ? String(city || '').trim().slice(0, 80) : '' };
}

/** 그날 기준의 여행 — 그날 나라를 골랐으면 시각·통화가 그 나라를 따른다 */
export function dayTrip(trip, day) {
  return day?.country ? { ...trip, country: day.country } : trip;
}

export function dayPlaceLabel(day) {
  if (!day?.country) return '';
  return [countryLabel(day.country), day.city].filter(Boolean).join(' · ');
}

/** 티켓의 도착지: 그날 도시 → 그날 나라 → 여행 목적지 */
export function destinationLabel(trip, day, countries) {
  if (day?.country) return day.city || countryLabel(day.country);
  return trip.destination || countries || trip.title;
}

/** 등록·수정 화면에서 한 번에 보여 줄 수 있는 날 수 (연도를 잘못 적었을 때 목록이 끝없이 길어지지 않게) */
const MAX_DAYS = 60;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 기간의 날짜 목록 [{ date, dayIndex }] — 아직 저장하지 않은 여행에도 쓴다 */
export function tripDates(start, end) {
  if (!DATE.test(start || '') || !DATE.test(end || '')) return [];
  const first = Date.parse(`${start}T00:00:00Z`);
  const count = Math.round((Date.parse(`${end}T00:00:00Z`) - first) / 86400000) + 1;
  if (!(count > 0)) return [];
  return Array.from({ length: Math.min(count, MAX_DAYS) }, (_, i) => ({
    date: new Date(first + i * 86400000).toISOString().slice(0, 10),
    dayIndex: i + 1
  }));
}
