/**
 * 오늘 화면의 날짜·시각 계산. 다른 모듈에 의존하지 않아 node 로 바로 검사한다.
 * 날짜는 UTC 가 아니라 기기 현지 날짜를 쓴다.
 */

const pad = (n) => String(n).padStart(2, '0');

export function localDate(now) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function tripPhase(trip, today) {
  if (!trip) return 'none';
  if (!trip.startDate || today < trip.startDate) return 'before';
  if (trip.endDate && today > trip.endDate) return 'after';
  return 'during';
}

const dayNumber = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

/** 출발까지 남은 날 수 */
export function daysUntil(trip, today) {
  if (!trip?.startDate) return null;
  return dayNumber(trip.startDate) - dayNumber(today);
}

/** 상단 첫 줄: "D-30" / "2일째" / "완료". 보고 있는 날이 아니라 오늘 기준 */
export function tripStatus(trip, today) {
  if (!trip?.startDate) return null;
  const phase = tripPhase(trip, today);
  if (phase === 'after') return '완료';
  const left = daysUntil(trip, today);
  return phase === 'before' ? `D-${left}` : `${1 - left}일째`;
}

/** "1.10 (일)" */
function shortDay(date) {
  const [, m, d] = date.split('-').map(Number);
  return `${m}.${d} (${'일월화수목금토'[(dayNumber(date) + 4) % 7]})`;
}

/** 상단 티켓에 적을 글. 여행 중이거나 날짜에 나라를 골랐으면(here) 현지 시각·환율, 그 외에는 기간 */
export function ticketInfo(trip, today, { countries, clocks, rate, here }) {
  if (!trip?.startDate) return { stubLabel: '', stubValue: null, line1: '여행 기간이 아직 없어요', line2: countries };
  const phase = tripPhase(trip, today);
  const end = trip.endDate || trip.startDate;
  const nights = dayNumber(end) - dayNumber(trip.startDate);
  const range = `${shortDay(trip.startDate)} – ${shortDay(end)}`;
  const summary = [nights ? `${nights}박 ${nights + 1}일` : '당일치기', countries].filter(Boolean).join(' · ');
  const local = phase === 'during' || (here && phase !== 'after');
  return {
    stubLabel: phase === 'before' ? '출발까지' : '여행',
    stubValue: tripStatus(trip, today),
    line1: (local && clocks) || range,
    line2: (local && rate) || summary
  };
}

/** 직접 고른 날이 있으면 그 날, 없으면 여행 중에는 오늘, 그 외에는 1일차 */
export function pickDay(days, pickedId, today, phase) {
  if (!days?.length) return null;
  return (
    days.find((d) => d.id === pickedId) ||
    (phase === 'during' ? days.find((d) => d.date === today) : null) ||
    days[0]
  );
}

/** "HH:MM" 또는 '' (시각이 없거나 형식이 다르면) */
export function hm(value) {
  const text = String(value || '').slice(0, 5);
  return /^\d{2}:\d{2}$/.test(text) ? text : '';
}

const minutesOf = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3, 5));

/** 아직 남은 일정 중 가장 이른 것. 시각이 없는 장소는 대상에서 뺀다 */
export function nextStop(items, nowHm) {
  let best = null;
  for (const item of items || []) {
    const time = hm(item.startTime);
    if (!time || time < nowHm) continue;
    if (!best || time < hm(best.startTime)) best = item;
  }
  return best ? { item: best, minutes: minutesOf(hm(best.startTime)) - minutesOf(nowHm) } : null;
}

export function isPast(item, nowHm) {
  const time = hm(item.startTime);
  return Boolean(time) && time < nowHm;
}

/** 다음 일정 블록(높이 block)이 화면 아래로 가려졌을 때 올려야 할 만큼. 보이면 0 */
export function revealOffset(y, viewHeight, block) {
  return Math.max(0, y + block - viewHeight);
}

export function countdownLabel(minutes) {
  if (minutes <= 0) return '지금';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}분 뒤`;
  return rest ? `${hours}시간 ${rest}분 뒤` : `${hours}시간 뒤`;
}

/**
 * 보여 줄 현지 시각. 여행 중에는 기기와 같은 시각을 쓰는 곳 하나만 고른다.
 * (앱의 시간대 이름은 나라를 묶은 것이라 기기 시간대 이름과 다를 수 있어 시각으로 비교한다)
 */
export function pickClocks(clocks, deviceHm, phase) {
  if (phase === 'after') return [];
  if (phase === 'during') {
    const here = clocks.find((c) => c.time === deviceHm);
    if (here) return [here];
  }
  return clocks.slice(0, 2);
}

/** "1유로 1,490원". 환율을 받은 적이 없거나 원화면 null */
export function rateLine({ code, name, krw, updatedAt }) {
  if (!updatedAt || !krw || code === 'KRW') return null;
  const unit = krw < 10 ? 100 : 1;
  return `${unit}${name} ${Math.round(krw * unit).toLocaleString('ko-KR')}원`;
}
