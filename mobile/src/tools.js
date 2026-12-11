/** 화면 이름 — 하단 탭, 루트 Stack, 더보기 목록 */
export const TAB_ROUTES = {
  today: '일정',
  map: '지도',
  voucher: '티켓',
  phrase: '회화',
  more: '더보기'
};

export const STACK_ROUTES = {
  place: '장소',
  importShare: '공유 가져오기',
  exchange: '환율',
  emergency: '긴급',
  record: '기록',
  expense: '지출',
  packing: '준비물',
  share: '공유',
  settings: '여행 관리'
};

export const MORE_ITEMS = [
  { route: STACK_ROUTES.exchange, label: '환율', icon: 'cash-outline' },
  { route: STACK_ROUTES.emergency, label: '긴급', icon: 'medkit-outline' },
  { route: STACK_ROUTES.expense, label: '지출', icon: 'card-outline' },
  { route: STACK_ROUTES.record, label: '기록', icon: 'create-outline' },
  { route: STACK_ROUTES.packing, label: '준비물', icon: 'bag-check-outline' },
  { route: STACK_ROUTES.share, label: '공유', icon: 'share-social-outline' },
  { route: STACK_ROUTES.settings, label: '여행 관리·설정', icon: 'settings-outline' }
];
