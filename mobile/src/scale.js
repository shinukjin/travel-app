/** 창 폭별 글자·아이콘 배율. 의존성이 없어 node 로 바로 검사한다. */

/** 휴대폰의 글자 크기 설정은 이 배율까지만 따른다 */
export const MAX_FONT_MULTIPLIER = 1.3;

/** 좁은 폰 1 / 접은 폴드·큰 폰 1.08 / 펼친 화면·태블릿 1.2 */
export function uiScale(width) {
  if (width >= 600) return 1.2;
  return width >= 400 ? 1.08 : 1;
}

/** 글자가 든 고정 크기 칸(시각 열, 날짜 원 등)에 곱한다 */
export function textBoxScale(width, fontScale = 1) {
  return uiScale(width) * Math.min(Math.max(fontScale, 1), MAX_FONT_MULTIPLIER);
}

/** 크기를 적지 않은 글자는 부모 크기를 물려받아야 하므로 건드리지 않는다 */
export function scaleText(style, scale) {
  const out = { ...style };
  if (out.fontSize) out.fontSize *= scale;
  if (out.lineHeight) out.lineHeight *= scale;
  return out;
}
