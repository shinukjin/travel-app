## 모바일 앱 구조 (요약)

- 진입: `mobile/App.js` — 하단 탭(**일정·지도·티켓·회화·더보기**), 나머지는 Stack 화면(장소, 공유 가져오기, 환율, 긴급, 기록, 준비물, 공유, 여행 관리). 이름은 `src/tools.js`의 `TAB_ROUTES`·`STACK_ROUTES`·`MORE_ITEMS`
- **일정 탭**(`TodayScreen`): 티켓 헤더(`TripTicket`) + `DAY n` 날짜 띠 + 타임라인, 여행 전·중·후 상태, 일정 편집. 날짜·다음 일정 계산은 `src/today.js`
- **지도 탭**(`MapHubScreen`): 위쪽 `MapHubMenuBadge`로 일정 지도 / 주변 탐색 전환. 하단 탭바는 항상 보임
- 지도: Google Maps (웹 `GoogleMap.web.js`, 네이티브 `MapScreen.native.js` + `PROVIDER_GOOGLE`)
- 일정 패널: `MapSheet.*`, 스냅·지도 위 배치 `mapSheetSnap.js`, 드래그로 peek/half/full
- 로그인: 저장된 세션이 있으면 서버 확인 전에 바로 연다(오프라인·토큰 만료 포함, 규칙 `src/offlineAuth.js`). 로그인 토큰 없는 데이터 요청은 `src/supabase.js`에서 실패 처리 — 빈 결과가 저장본을 덮지 않게
- 레이아웃: `mobile/src/layout.js` (`LayoutProvider`) — Fold·넓은 화면 대응
- 지출: `ExpenseSheet`·`ExpenseScreen`. 폰에 먼저 저장하고 서버로 올린다(`src/expenses.js`, DB `0008_expenses.sql`)
- 티켓 PDF: 원본은 폰의 앱 전용 폴더에만(`src/voucherFiles.js`, `src/pdfDevice.js`). 서버에는 올리지 않는다. 네이티브 모듈이라 새 빌드가 필요
- 회화 자동 번역: 구글 ML Kit 기기 번역. 로컬 모듈 `modules/mlkit-translate`(안드로이드 전용, 키 없음), `src/translateDevice.js`·`src/translation.js`. 이 모듈이 없는 빌드·웹에서는 번역 버튼을 감춘다
- 날짜별 나라·도시: `schedules.country·city`(`0009_day_location.sql`), 계산은 `src/dayLocation.js`
- 데이터: `GuideProvider`, `loadGuideCache` / 동기화 — **시드 샘플 데이터 제거됨**, 사용자 웹 또는 앱에서 직접 입력

## 화면 규칙

- 색·글자 크기·모서리는 `src/theme.js` 토큰만 쓴다 (글자 13·15·17·20·26·34, 터치 영역 48 이상)
- 공통 컴포넌트는 `src/ui.js`, 되돌릴 수 없는 작업 확인은 `src/confirm.js`
- 티켓·회화·준비물·긴급·지출·기록·환율·더보기는 큰 문장 상단(`components/HeadlineHeader.js` + `headerArt.js`, 티켓·회화는 전용 상단)과 티켓 카드(`components/TicketCard.js`)를 쓴다. 화면 제목 글자는 두지 않는다
- 추가 버튼은 `ActionBar`(하단 고정, 오른쪽)에 둔다. 보조 동작은 왼쪽. 예외: 오늘 화면의 `장소 추가`·`시간순 정렬`은 위쪽(편집 목록 위에 같은 폭 두 버튼, 빈 날은 `EmptyDay` 카드 안)
- 글자·아이콘은 창 폭에 따라 커진다(`src/scale.js`: 400 미만 1.0 / 400–599 1.08 / 600 이상 1.2). `src/Text.js`·`ui.js`의 `Icon`을 쓰고, 글자가 든 고정 크기 칸에는 `useLayout().textScale`을 곱한다
- 검사: 저장소 루트에서 `node --test "mobile/test/*.test.mjs"` — 고친 화면은 `test/ui-rules.test.mjs`의 `DONE`에 추가

주요 경로:

- `mobile/src/screens/TodayScreen.js`, `mobile/src/components/today/`, `mobile/src/components/schedule/`
- `mobile/src/components/MapHubMenuBadge.js`, `MapSheet.*.js`
- `mobile/src/mapsConfig.js`, `web/src/mapsKey.js`
