/**
 * 색·글자·간격 토큰. 화면 코드에는 색 값을 직접 쓰지 않고 여기 값만 쓴다.
 * 햇빛 아래에서 읽히도록 글씨 조합은 4.5:1 이상 (test/theme.test.mjs 가 검사).
 */
const palette = {
  ink: '#16263C',
  sub: '#4F5F76',
  bg: '#FFFFFF',
  cobalt: '#1C4DA8',
  soft: '#EEF2FA',
  /** 다음·지금 일정에만 */
  next: '#FFE29A',
  danger: '#B3261E',
  dangerSoft: '#FCEDEB',
  success: '#1E6B4F',
  /** 입력칸 테두리 */
  control: '#75849A',
  /** 로고의 노랑 — 티켓의 뜯는 쪽·비행기 */
  ticket: '#F2B33D',
  /** 선택한 날짜 낱장의 바탕 */
  ticketSoft: '#FFF7DB',
  /** 길찾기 아이콘 */
  route: '#D9480F',
  /** 구분선·타임라인 (장식 — 뜻을 이것만으로 전하지 않는다) */
  hair: '#E3E8EF',
  rail: '#C3CCDA'
};

export const colors = {
  ...palette,
  onAccent: '#FFFFFF',
  overlay: 'rgba(22, 38, 60, 0.5)',
  map: '#E0EEF8',
  /** 시작 화면 바탕 — app.json 의 splash 색과 같아야 한다 */
  splash: '#10263F',
  /** 어두운 바탕의 보조 글씨 */
  onDarkSub: 'rgba(255, 255, 255, 0.72)',
  /** 일정 지도 핀 */
  pin: '#E5484D',
  /** 사진 크게 보기(어두운 바탕) 위의 버튼 */
  onDarkSoft: 'rgba(255, 255, 255, 0.16)',
  // 옛 이름 — 새 값의 별칭. 참조가 없어지면 지운다.
  card: palette.bg,
  surfaceMuted: palette.soft,
  surfaceTint: palette.soft,
  accentSoft: palette.soft,
  forestSoft: palette.soft,
  muted: palette.sub,
  faint: palette.sub,
  accent: palette.cobalt,
  accentDark: palette.cobalt,
  line: palette.hair,
  forest: palette.success,
  forestInk: palette.success,
  tramSoft: palette.next
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32
};

/** 목록 줄 0 / 입력·칩 12 / 버튼 14 / 다음 일정 블록 16 / 바텀시트 20 */
export const radius = {
  input: 12,
  button: 14,
  block: 16,
  sheet: 20,
  pill: 999,
  // 옛 이름
  control: 12,
  card: 16
};

/** 글자 크기 6단계, 굵기 400 / 600 / 700 */
export const type = {
  caption: { fontSize: 13, fontWeight: '600', color: palette.sub, lineHeight: 18 },
  meta: { fontSize: 15, fontWeight: '400', color: palette.sub, lineHeight: 21 },
  body: { fontSize: 17, fontWeight: '400', color: palette.ink, lineHeight: 25 },
  section: { fontSize: 20, fontWeight: '700', color: palette.ink, lineHeight: 27, letterSpacing: -0.3 },
  title: { fontSize: 26, fontWeight: '700', color: palette.ink, lineHeight: 33, letterSpacing: -0.5 },
  big: { fontSize: 34, fontWeight: '700', color: palette.ink, lineHeight: 41, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  /** 회화 "크게 보기" 처럼 상대에게 보여 주는 글씨에만 */
  showcase: { fontSize: 44, fontWeight: '700', lineHeight: 56, letterSpacing: -0.5 }
};

export const TAB_BAR_BASE = 64;
export const TAB_BAR_FLOAT = 0;
/** 터치 영역 최소 크기 */
export const TOUCH = 48;

export function contentPad(bottomInset = 0, topInset = 0, gutter = 20, tabBar = true) {
  const paddingTop = topInset > 0 ? topInset + space.sm : space.lg;
  return {
    paddingHorizontal: gutter,
    paddingTop,
    paddingBottom: (tabBar ? TAB_BAR_BASE + TAB_BAR_FLOAT : 0) + bottomInset + space.xl
  };
}

/** 그림자는 지도 위에 뜨는 것과 바텀시트·대화상자에만 쓴다 */
export const shadow = {
  float: {
    shadowColor: palette.ink,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6
  }
};

/** 하단 고정(도킹) 탭바 — 헤어라인으로 구분 */
export function tabBarStyleForInset(bottomInset = 0, sideInset = 0) {
  return {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: TAB_BAR_BASE + bottomInset,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.hair,
    paddingBottom: bottomInset,
    paddingHorizontal: Math.min(sideInset, 8)
  };
}

/** 지도 등 — 하단 탭 완전 숨김 (웹 tablist 잔상 방지) */
export const hiddenTabBarStyle = {
  display: 'none',
  height: 0,
  minHeight: 0,
  opacity: 0,
  overflow: 'hidden',
  pointerEvents: 'none'
};

/** 분류는 아이콘과 이름으로 구분한다 (색 타일을 쓰지 않는다) */
export const categoryMeta = {
  FOOD: { label: '맛집', icon: 'restaurant-outline', color: palette.sub, soft: palette.soft },
  SIGHT: { label: '관광', icon: 'camera-outline', color: palette.sub, soft: palette.soft },
  STAY: { label: '숙소', icon: 'bed-outline', color: palette.sub, soft: palette.soft },
  TRANSIT: { label: '교통', icon: 'airplane-outline', color: palette.sub, soft: palette.soft }
};

export const voucherMeta = {
  FLIGHT: { label: '항공', icon: 'airplane' },
  HOTEL: { label: '호텔', icon: 'bed' },
  TICKET: { label: '티켓', icon: 'ticket' }
};

export const packingMeta = {
  DOCS: { label: '서류', icon: 'document-text' },
  CLOTHES: { label: '의류', icon: 'shirt' },
  GEAR: { label: '전자기기', icon: 'phone-portrait' },
  TOILETRY: { label: '세면', icon: 'water' },
  MEDICINE: { label: '약', icon: 'medkit' },
  OTHER: { label: '기타', icon: 'cube' }
};

export { countryFlag, countryLabel, countryLabels, parseCountries } from './countries.js';

export function formatRange(start, end) {
  if (!start || !end) return '';
  const a = start.split('-');
  const b = end.split('-');
  return `${Number(a[1])}.${Number(a[2])} – ${Number(b[1])}.${Number(b[2])}`;
}

export function formatWeek(date) {
  if (!date) return '';
  return ['일', '월', '화', '수', '목', '금', '토'][new Date(`${date}T00:00:00`).getDay()] || '';
}

export function formatDay(date) {
  if (!date) return '';
  const [, m, d] = date.split('-');
  return `${Number(m)}월 ${Number(d)}일 (${formatWeek(date)})`;
}

export function formatTime(value) {
  return value ? String(value).slice(0, 5) : '—';
}
