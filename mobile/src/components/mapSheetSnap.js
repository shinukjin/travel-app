// 접힌 상태에서도 제목·요약이 탭바에 붙지 않고 읽히도록 여유를 둔다
export const PEEK_BODY = 104;
export const TAB_CLEARANCE = 72;

export function computeSnaps(frame, bottomInset = 0) {
  const peek = PEEK_BODY + bottomInset;
  const half = Math.round(frame * 0.52);
  const full = Math.max(half + 48, frame - TAB_CLEARANCE);
  const min = peek;
  const max = Math.max(full, half);
  return { peek, half, full, min, max };
}

export function modeFromHeight(h, snaps) {
  const dist = (target) => Math.abs(h - target);
  if (dist(snaps.peek) <= dist(snaps.half) && dist(snaps.peek) <= dist(snaps.full)) return 'peek';
  if (dist(snaps.half) <= dist(snaps.full)) return 'half';
  return 'full';
}

export function clampHeight(h, snaps) {
  return Math.min(snaps.max, Math.max(snaps.min, h));
}

// 지도 위쪽 배치: 일정 지도/주변 탐색 전환(높이 50) → 분류 칩(48) → 지도 버튼
export const chipsTop = (insetTop = 0) => Math.max(insetTop, 8) + 8 + 50 + 8;
export const belowChips = (insetTop = 0) => chipsTop(insetTop) + 48 + 8;
