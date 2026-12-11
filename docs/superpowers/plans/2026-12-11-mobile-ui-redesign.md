# 모바일 UI 재구성 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 여행 중 첫 화면에서 오늘 일정을 보고, 지도·티켓·회화·긴급을 1번 탭으로 여는 앱으로 `mobile/`의 메뉴와 화면을 바꾼다.

**Architecture:** 하단 탭을 `오늘 · 지도 · 티켓 · 회화 · 더보기`로 바꾸고, 더보기 항목은 루트 Stack에 올린다. `오늘`은 홈과 일정을 합친 새 화면이며, 날짜·시기·다음 일정 계산은 RN에 의존하지 않는 `src/today.js`에 둔다. 일정 편집 로직은 `ScheduleScreen`에서 그대로 옮긴다.

**Tech Stack:** Expo 58, React Native 0.88, React Navigation 7, Ionicons, Pretendard. 테스트는 Node 24 내장 `node --test`. 새 라이브러리 없음.

**Spec:** `docs/ui-재구성-설계.md` (화면 근거: `docs/ui-진단.md`, 시안: `docs/ui-screens/mockups/today-final.png`)

## Global Constraints

- 기능, DB 스키마, `supabaseApi.js`는 바꾸지 않는다. UI와 내비게이션만 바꾼다. 지출 기록은 만들지 않는다.
- 오프라인 동작을 유지한다.
- `.native.js` / `.web.js` 쌍 파일은 둘 다 고친다.
- 새 라이브러리를 추가하지 않는다. 필요해지면 이유를 설명하고 먼저 묻는다.
- `.env`는 읽지 않는다. **커밋하지 않는다** (사용자가 요청할 때만). 각 Task는 `git status --short` 확인으로 끝낸다.
- 지도 화면(일정 지도 / 주변 탐색)의 구조와 날짜 계산은 바꾸지 않는다.
- 주석·문구는 한국어.
- 색: ink `#16263C`, sub `#4F5F76`, bg `#FFFFFF`, cobalt `#1C4DA8`, soft `#EEF2FA`, next `#FFE29A`, danger `#B3261E`, dangerSoft `#FCEDEB`, success `#1E6B4F`, control `#75849A`, hair `#E3E8EF`, rail `#C3CCDA`. 화면 코드에 색 값을 직접 쓰지 않는다.
- 글자: 굵기 400 / 600 / 700, 크기 13 / 15 / 17 / 20 / 26 / 34. 시각·금액은 `tabular-nums`.
- 간격 4/8/12/16/24/32, 좌우 여백 20. 모서리: 목록 줄 0, 입력·칩 12, 버튼 14, 다음 일정 블록 16, 시트 20, `긴급`은 알약형. 그림자는 시트·대화상자에만.
- 모든 터치 영역 48dp 이상(`hitSlop`이 아니라 보이는 상자 또는 감싼 상자의 크기로 맞춘다). 본문 대비 4.5:1 이상.
- 빈 화면은 한 문장과 버튼 하나. 되돌릴 수 없는 삭제는 확인을 거친다. 버튼은 눌림 반응이 있어야 한다.

## Review Focus

| # | 실패하기 쉬운 입력 | 기대 동작 | 검사하는 곳 |
|---|---|---|---|
| 1 | 기기 시간대는 `Europe/Madrid`인데 앱은 스페인을 `Europe/Paris`로 묶음 | 이름이 아니라 현재 시각으로 비교해 스페인 시각 하나를 보여 준다 | Task 4 |
| 2 | 현지 00:30 (UTC로는 전날) | `오늘`은 기기 날짜를 고른다 | Task 4 |
| 3 | 시각이 없거나 시간순이 아닌 일정 | 가장 이른 남은 일정이 "다음"이고, 시각 없는 장소는 대상에서 빠진다 | Task 4 |
| 4 | 환율을 한 번도 받지 않았거나 원화 여행 | 환율 줄을 숨긴다 (기본값을 실제 환율처럼 보여 주지 않는다) | Task 4 |
| 5 | Stack 화면에서 새 여행 저장 후 뒤로 가기 | 탭이 하나 더 쌓이지 않는다 (`navigate`가 아니라 `popTo`) | Task 3 |

## 파일 지도

| 파일 | 할 일 |
|---|---|
| `mobile/src/theme.js`, `fonts.js` | 새 토큰, 굵기 3단계 |
| `mobile/src/ui.js`, `components/StackPage.js`, `components/AppTabBar.js` | 공통 컴포넌트 |
| `mobile/src/confirm.js` (신규) | 웹·네이티브 공용 확인 대화상자 |
| `mobile/App.js`, `src/tools.js`, `src/tabNav.js`, `src/GuideContext.js` | 새 탭·Stack |
| `mobile/src/screens/MoreScreen.js`(다시 씀), `RecordScreen.js`(신규), `TodayScreen.js`(신규) | 새 화면 |
| `mobile/src/today.js` (신규) | 날짜·시기·다음 일정 순수 함수 |
| `mobile/src/components/schedule/` (신규) | 편집 모드 |
| `mobile/src/components/today/` (신규) | 오늘 화면 조각 |
| `mobile/test/*.test.mjs` (신규) | 토큰 대비, 계산, 라우트, 화면 규칙 |
| `docs/ui-screens/audit.js` (신규) | 브라우저에서 터치 영역·대비 측정 |

공통 실행 방법

- 테스트(저장소 루트): `node --test "mobile/test/*.test.mjs"`. "Reparsing as ES module" 경고는 정상이다.
- 화면 확인: Expo 웹 `http://localhost:8081`(떠 있지 않으면 `mobile/`에서 `npx expo start --web --port 8081`), 크기 390×844. 로그인이 필요하면 사용자에게 요청한다.
- 화면 측정: `docs/ui-screens/audit.js`를 브라우저에 주입한 뒤 `window.__audit()`.

---

### Task 1: 토큰과 검사 도구

**Files:**
- Modify: `mobile/src/theme.js` (전체), `mobile/src/fonts.js:15-27`
- Create: `mobile/test/theme.test.mjs`, `mobile/test/ui-rules.test.mjs`, `docs/ui-screens/audit.js`

**Interfaces (Produces):**
- `colors.{ink,sub,bg,cobalt,soft,next,danger,dangerSoft,success,control,hair,rail,onAccent,overlay,map}`
- 옛 이름은 새 값의 별칭으로 남긴다: `muted·faint→sub`, `accent·accentDark→cobalt`, `accentSoft·surfaceMuted·surfaceTint·sand·forestSoft→soft`, `card·surface·bgTop·tabBar→bg`, `navy·tramInk→ink`, `line·lineHair→hair`, `forest·forestInk→success`, `tram·tramSoft→next`
- `type.{caption:13, meta:15, body:17, section:20, title:26, big:34}` (각각 완성된 스타일 객체), `radius.{input:12, button:14, block:16, sheet:20, pill:999}` (`sm·control·card` 별칭 유지)
- `contentPad(bottomInset, topInset, gutter = 20, tabBar = true)`
- `ui-rules.test.mjs`의 `DONE` 배열: 화면을 고치는 Task가 파일 경로를 추가한다

- [ ] **Step 1: 실패하는 테스트 작성**

```js
// theme.test.mjs
import { colors } from '../src/theme.js';
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test('글씨 조합은 4.5:1 이상', () => {
  for (const [fg, bg] of [['ink','bg'],['ink','next'],['sub','bg'],['sub','soft'],['sub','next'],['cobalt','bg'],
    ['cobalt','soft'],['onAccent','cobalt'],['danger','dangerSoft'],['success','bg']]) {
    assert.ok(ratio(colors[fg], colors[bg]) >= 4.5, `${fg} on ${bg}`);
  }
  assert.ok(ratio(colors.control, colors.bg) >= 3);
});
test('옛 이름은 새 값', () => {
  assert.equal(colors.muted, colors.sub);
  assert.equal(colors.faint, colors.sub);
  assert.equal(colors.accent, colors.cobalt);
});
```

```js
// ui-rules.test.mjs
const DONE = [];
const SIZES = new Set([13, 15, 17, 20, 26, 34]);
for (const file of DONE) {
  test(file, () => {
    const src = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.deepEqual(src.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\(|'white'|"white"/g) ?? [], [], '색 직접 사용');
    assert.deepEqual([...src.matchAll(/fontSize: *([\d.]+)/g)].map((m) => +m[1]).filter((n) => !SIZES.has(n)), [], '글자 크기');
    assert.doesNotMatch(src, /borderStyle: *'dashed'/);
    assert.doesNotMatch(src, /도구 (탭|→)|여행 탭|어드민|Supabase["']|Places API|\.sql|예전 방식/);
  });
}
```

- [ ] **Step 2:** `node --test "mobile/test/*.test.mjs"` → `theme.test.mjs` FAIL (`colors.sub` 없음)
- [ ] **Step 3:** `theme.js`를 위 인터페이스로 바꾼다. `export { ... } from './countries'`는 Node에서도 읽히도록 `'./countries.js'`로 쓴다. `categoryMeta`의 `color`는 `colors.sub`, `soft`는 `colors.soft`. `fonts.js`의 `BY_WEIGHT`는 500→Regular, 800·900→Bold, 800 예외 줄 삭제
- [ ] **Step 4:** 테스트 PASS
- [ ] **Step 5:** `audit.js` 작성: `window.__audit()`는 `{ small: 48 미만 button·tab·input, unnamed: 이름 없는 버튼, lowContrast: 4.5 미만 글자, sizes: 쓰인 글자 크기 }`를 돌려주고, `window.__tap(label, nth = 0)`은 접근성 이름으로 누른다
- [ ] **Step 6:** 웹에서 앱이 오류 없이 뜨는지 확인 (콘솔 오류 0), `git status --short`

### Task 2: 공통 컴포넌트

**Files:**
- Modify: `mobile/src/ui.js:35-106` 및 해당 스타일, `mobile/src/components/StackPage.js`, `mobile/src/components/AppTabBar.js`
- Create: `mobile/src/confirm.js`

**Interfaces (Produces):**
- `Screen({ ..., tabBar = true, scrollRef })` — `tabBar=false`면 아래 여백에서 탭바 높이를 뺀다
- `Button({ label, onPress, variant: 'primary'|'secondary'|'text'|'danger', disabled, icon })` — `ghost`는 `secondary`의 별칭. primary 52 높이
- `ListRow({ icon, title, sub, right, onPress, accessibilityLabel })` — 최소 60, 카드 없이 아래 hair 선
- `Chip({ label, selected, onPress, icon })` — 48
- `SegmentSwitch({ options: [{id,label}], value, onChange })` — 보이는 높이 34, 각 터치 60×48, 컨테이너에 `tablist` 역할을 주지 않는다 (`App.js`의 웹 CSS가 걸린다)
- `EmptyState({ message, actionLabel, onAction })`, `BackHeader({ title })` (뒤로 48×48)
- `StackPage({ title, children, contentStyle, back = true })` — `back=false`는 탭 화면: 뒤로 없음, 위 안전 영역 포함. `embed`는 Task 3까지 남긴다
- `confirm(title, message, onOk, okLabel = '삭제')` — `ScheduleScreen.js:43-52`의 `confirmDelete`를 옮긴 것

- [ ] **Step 1:** `DONE`에 `src/ui.js`, `src/components/StackPage.js`, `src/components/AppTabBar.js` 추가
- [ ] **Step 2:** 테스트 → 세 파일 FAIL
- [ ] **Step 3:** 구현. `ui.js`의 미사용 export(진단 7절)는 참조 0을 확인하고 이때 삭제한다. `AppTabBar`는 아이콘 뒤 알약 배경을 없애고 선택을 색(cobalt)·채움 아이콘·굵기로 표시, 탭 높이는 바 전체. `ui.js`의 `TravelLeg`는 터치 48, 글씨 13
- [ ] **Step 4:** 테스트 PASS, 웹에서 하단 탭과 `장소` 화면 `__audit().small`에 해당 컴포넌트가 없는지 확인, `git status --short`

### Task 3: 탭·메뉴 구조

**Files:**
- Modify: `mobile/App.js:22-76,157-163`, `src/tools.js`(다시 씀), `src/tabNav.js`, `src/GuideContext.js:80-91`, `src/screens/SettingsScreen.js:323`
- Create: `src/screens/MoreScreen.js`(다시 씀), `src/screens/RecordScreen.js`, `mobile/test/routes.test.mjs`
- Delete: `src/screens/{TravelHubScreen,ToolsHubScreen,RecordHubScreen}.js`, `src/components/HubShell.js`
- Modify(옛 메뉴 문구): `VoucherScreen.js:100`, `PhraseScreen.js:79`, `MemoScreen.js:89`, `ScheduleScreen.js:250`, `SharePlanScreen.js:214`, `components/MapEmptyHint.js:30`

**Interfaces:**
- Produces: `TAB_ROUTES = { today:'오늘', map:'지도', voucher:'티켓', phrase:'회화', more:'더보기' }`, `STACK_ROUTES = { place:'장소', importShare:'공유 가져오기', exchange:'환율', emergency:'긴급', record:'기록', packing:'준비물', share:'공유', settings:'여행 관리' }`, `MORE_ITEMS = [{ route, label, icon }]`
- Produces: `navigation.navigate('기록', { section: 'memo'|'memories' })`, `navigate('여행 관리', { newTrip: Date.now() } | { editTripId })`
- Consumes: Task 2의 `ListRow`, `BackHeader`, `SegmentSwitch`, `StackPage`

- [ ] **Step 1: 실패하는 테스트 작성** (`routes.test.mjs`)

```js
import { TAB_ROUTES, STACK_ROUTES, MORE_ITEMS } from '../src/tools.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('탭과 더보기 순서', () => {
  assert.deepEqual(Object.values(TAB_ROUTES), ['오늘', '지도', '티켓', '회화', '더보기']);
  assert.deepEqual(MORE_ITEMS.map((i) => i.label), ['환율', '긴급', '기록', '준비물', '공유', '여행 관리·설정']);
  for (const item of MORE_ITEMS) assert.ok(Object.values(STACK_ROUTES).includes(item.route));
});
test('새 여행 저장 후에는 탭을 새로 쌓지 않는다', () => {
  assert.doesNotMatch(read('src/screens/SettingsScreen.js'), /navigate\('Tabs'/);
  assert.match(read('src/screens/SettingsScreen.js'), /popTo\('Tabs'/);
});
```

- [ ] **Step 2:** 테스트 FAIL
- [ ] **Step 3:** 구현
  - `오늘` 탭은 Task 6까지 `ScheduleScreen`을 쓴다 (`HomeScreen`은 import만 끊고 Task 6에서 삭제)
  - `티켓`·`회화`는 `StackPage back={false}`, `embed` 제거. `환율`·`긴급`·`준비물`·`공유`·`여행 관리`는 기존 화면을 Stack에 올린다 (`SettingsScreen.js:398`의 뒤로 버튼이 그대로 동작)
  - `RecordScreen`: `BackHeader` + `SegmentSwitch[메모|사진]` + `<MemoScreen embed />` / `<MemoriesScreen embed />`. 허브의 좌우 밀기 전환은 없앤다
  - 새 여행 저장 후 `navigation.popTo('Tabs', { screen: '오늘' })`, `editTrip`은 `navigate('여행 관리', { editTripId: id })`
  - 옛 메뉴 문구 → "더보기 → 여행 관리·설정", "오늘 화면"
  - 웹 CSS의 색 값은 `colors` 토큰으로
- [ ] **Step 4:** 테스트 PASS
- [ ] **Step 5:** 웹 확인: 5개 탭, 더보기 6개 항목이 모두 열리고 뒤로 돌아옴, 티켓·회화에 뒤로 버튼 없음, Stack 화면에는 모두 있음. 여행 만들기 시트는 **저장하지 않고** 닫는다 (저장 후 이동은 코드 테스트로 확인하고, 실제 저장 확인은 사용자에게 맡긴다)
- [ ] **Step 6:** `git status --short`

### Task 4: 오늘 화면 계산 (`src/today.js`)

**Files:**
- Create: `mobile/src/today.js` (import 없음), `mobile/test/today.test.mjs`

**Interfaces (Produces):**
- `localDate(now: Date): 'YYYY-MM-DD'`
- `tripPhase(trip, today): 'none'|'before'|'during'|'after'` (시작일이 없으면 `before`)
- `daysUntil(trip, today): number`
- `pickDay(days, pickedId, today, phase): day | null` — 직접 고른 날 우선, 없으면 여행 중은 오늘, 그 외 1일차
- `hm(value): 'HH:MM' | ''`
- `nextStop(items, nowHm): { item, minutes } | null`, `isPast(item, nowHm): boolean`
- `countdownLabel(minutes): string`
- `pickClocks(clocks: [{name,time,short}], deviceHm, phase): clocks`
- `rateLine({ code, name, krw, updatedAt }): string | null`

- [ ] **Step 1: 실패하는 테스트 작성**

```js
const trip = { startDate: '2027-02-03', endDate: '2027-02-14' };
test('현지 날짜', () => assert.equal(t.localDate(new Date(2027, 1, 5, 0, 30)), '2027-02-05'));
test('여행 시기', () => {
  assert.equal(t.tripPhase(null, '2027-02-05'), 'none');
  assert.deepEqual(['2027-02-02','2027-02-03','2027-02-14','2027-02-15'].map((d) => t.tripPhase(trip, d)),
    ['before','during','during','after']);
  assert.equal(t.daysUntil(trip, '2026-12-11'), 54);
});
test('처음 선택되는 날', () => {
  const days = [{ id: 1, date: '2027-02-03' }, { id: 2, date: '2027-02-04' }];
  assert.equal(t.pickDay(days, null, '2027-02-04', 'during').id, 2);
  assert.equal(t.pickDay(days, null, '2027-03-01', 'after').id, 1);
  assert.equal(t.pickDay(days, 1, '2027-02-04', 'during').id, 1);
  assert.equal(t.pickDay(days, 99, '2027-02-04', 'during').id, 2);
  assert.equal(t.pickDay([], null, '2027-02-04', 'during'), null);
});
test('다음 일정', () => {
  const items = [{ id: 1, startTime: '15:00:00' }, { id: 2, startTime: null }, { id: 3, startTime: '10:00' }, { id: 4, startTime: '08:00' }];
  assert.deepEqual(t.nextStop(items, '09:12'), { item: items[2], minutes: 48 });
  assert.equal(t.nextStop(items, '10:00').minutes, 0);
  assert.equal(t.nextStop(items, '15:01'), null);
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
});
test('환율 줄', () => {
  const base = { code: 'EUR', name: '유로', krw: 1490.4, updatedAt: '2027-02-04' };
  assert.equal(t.rateLine(base), '1유로 1,490원');
  assert.equal(t.rateLine({ ...base, code: 'JPY', name: '엔', krw: 9.2 }), '100엔 920원');
  assert.equal(t.rateLine({ ...base, updatedAt: null }), null);
  assert.equal(t.rateLine({ ...base, code: 'KRW' }), null);
  assert.equal(t.rateLine({ ...base, krw: null }), null);
});
```

- [ ] **Step 2:** FAIL (모듈 없음)
- [ ] **Step 3:** 구현 (`pickClocks`는 최대 2개)
- [ ] **Step 4:** PASS, `git status --short`

### Task 5: 일정 편집 모드 분리

**Files:**
- Create: `src/components/schedule/useScheduleDraft.js`, `src/components/schedule/ScheduleEditor.js`
- Modify: `src/screens/ScheduleScreen.js:20-70,82-240,300-390`, `src/components/PlacePicker.js` (스타일, `:735-759`)

**Interfaces:**
- Produces: `useScheduleDraft({ trip, day, refresh })` → `{ editing, draft, dirty, saving, start(), startWithPicker(), cancel(), patch(key, change), move(index, delta), remove(key), sortByTime(), save(), guard(action), picker }` — `guard`는 저장 안 한 변경이 있으면 확인 후 `action` 실행, `picker`는 `PlacePicker`에 그대로 펼치는 props
- Produces: `<ScheduleEditor controller={...} />`
- Consumes: `confirm`, `colors`, `Button`

동작은 지금 `ScheduleScreen`과 같아야 한다: 시각·메모 입력, 위·아래, 빼기, 시간순 정렬, 저장·취소, 날짜 전환 때 확인, 내 장소 삭제는 저장 때 반영, `api.replaceScheduleItems` 호출 모양.

- [ ] **Step 1:** `DONE`에 `src/components/schedule/ScheduleEditor.js`, `src/components/PlacePicker.js` 추가 → FAIL
- [ ] **Step 2:** 로직을 훅으로 옮기고 편집 화면을 새 모양으로: 줄은 타임라인 모양, 시각은 테두리 없이 15/600(터치 52×48), 위·아래는 soft 알약(보이는 36, 각 48×48, 끝은 흐리고 비활성), 빼기는 sub 색 `✕` 48×48, 형식 오류는 danger와 줄 아래 안내. 저장 버튼은 하나만
- [ ] **Step 3:** `PlacePicker`: 버튼 안의 버튼 제거(형제로), 담기·삭제 48
- [ ] **Step 4:** 테스트 PASS. 웹에서 편집 → 장소 추가 → 순서·시각 바꾸기 → **취소** (저장하지 않음), 콘솔의 중첩 버튼 오류 없음, `git status --short`

### Task 6: 오늘 화면

**Files:**
- Create: `src/screens/TodayScreen.js`, `src/components/today/{TodayHeader,DayStrip,Timeline,PhaseBlocks}.js`
- Modify: `App.js` (`오늘` → `TodayScreen`)
- Delete: `src/screens/HomeScreen.js`, `src/screens/ScheduleScreen.js`

**Interfaces:**
- Consumes: `today.js` 전부, `useScheduleDraft`/`ScheduleEditor`, `useGuide()`, `travelLeg`, `navigatePlaceInfo`, `timezonesForTrip`·`clockFor`, `currenciesForTrip`·`currencyName`, `loadFxRates`·`krwPer`, `storage.getMemos/getMedia`
- Produces: `TodayHeader({ date, subtitle, offline, trips, tripId, onSelectTrip, onEmergency })`, `DayStrip({ days, selectedId, todayStr, onSelect })`, `Timeline({ items, nowHm, onOpen, onDirections, onNextLayout })` (`nowHm`이 `null`이면 강조 없음), `Onboarding`, `BeforeBlock`, `RateRow`, `RecapBlock`

규칙 (설계 7절):
- "지금"은 1분마다, 그리고 화면에 돌아올 때 갱신한다. 날짜 계산은 `localDate`만 쓰고 `GuideContext`의 `nextStop`은 쓰지 않는다.
- 헤더: 선택한 날의 날짜, "여행 N일째"(`day.dayIndex`), 현지 시각 `pickClocks` 결과("포르투갈 09:12 (한국 −9시간)"), 오프라인 표시, `긴급` 알약. 여행 2개 이상일 때만 전환(편집 중에는 숨김). 전환은 `sortTripsForHome` 순서.
- 날짜 띠: 48×64, 선택은 40 원 채움, 일정 있는 날은 점, 처음에 선택한 날이 보이게 가로 스크롤.
- 타임라인: `nameLocal` 표시, 이동 시간 줄(누르면 경로), 줄 누르면 장소 상세, 길찾기는 줄 버튼과 **형제**, 좌표가 없으면 지금처럼 처리. 다음 일정은 해당 줄이 커진 블록(높이 약 110, next 색), 지난 일정은 회색 점·sub.
- 첫 진입 때 다음 블록이 화면 밖이면 그 위치로 스크롤(한 번만).
- 아래 글자 버튼 줄(48, 15/600, cobalt): `편집` / `오늘 기록`(오늘을 선택했을 때, `기록` memo) / 여행 후에는 `다음 여행 만들기`.
- 일정 없는 날: 한 문장 + `장소 추가`(`startWithPicker`).
- 시기별 위쪽 블록은 설계의 표 그대로. 편집 중에는 위·아래 블록을 숨긴다.
- 요약 통계는 `HomeScreen`과 같은 계산(일수, 중복 없는 장소 수, 메모, 사진).

- [ ] **Step 1:** `DONE`에 새 파일 5개 추가 → FAIL (파일 없음)
- [ ] **Step 2:** 구현, `HomeScreen.js`·`ScheduleScreen.js` 삭제
- [ ] **Step 3:** `node --test "mobile/test/*.test.mjs"` PASS
- [ ] **Step 4:** 웹 확인 (여행 전, 실제 데이터): D-day, 준비물 행, `편집`, 1일차 선택
- [ ] **Step 5:** 웹 확인 (여행 중, 가짜 데이터): `localStorage`의 `cache.trips`·`cache.schedules`를 백업 → 오늘이 여행 안에 들도록 날짜를 옮기고 지금 시각 전후의 일정 5개를 넣음 → `/rest/v1/` 요청만 실패시키는 initScript로 새로고침 (서버에는 아무것도 쓰지 않고, 인증 요청과 기기 날짜는 건드리지 않음) → 다음 블록·지난 일정·오프라인 표시·환율 줄 확인 → 백업 복원 후 새로고침
- [ ] **Step 6:** `__audit()`에 48 미만·대비 미달 없음, `git status --short`

### Task 7: 티켓·회화

**Files:** Modify `src/screens/VoucherScreen.js`, `src/screens/PhraseScreen.js`

- [ ] **Step 1:** `DONE`에 두 파일 추가 → FAIL
- [ ] **Step 2:** 티켓: 카드·점선 절취선 대신 목록 줄, 본문(예약번호) 17 이상, 선택한 종류 아이콘 `onAccent`(`:177`), "복사·공유" 48(`:238`), 빈 화면은 한 문장 + 추가 버튼 하나
- [ ] **Step 3:** 회화: "크게 보기" 48 높이의 보조 버튼(`:175-178`), 들려주기·분류 48, "어드민" 문구 삭제(`:199`)
- [ ] **Step 4:** PASS, 웹에서 두 탭 `__audit()` 통과, `git status --short`

### Task 8: 긴급·환율·준비물

**Files:** Modify `src/screens/EmergencyScreen.js`, `ExchangeScreen.js`, `PackingScreen.js`

- [ ] **Step 1:** `DONE`에 세 파일, `routes.test.mjs`에 아래 검사 추가 → FAIL

```js
test('긴급 연락처 삭제는 확인을 거친다', () => {
  assert.match(read('src/screens/EmergencyScreen.js'), /confirm\(/);
});
```

- [ ] **Step 2:** 긴급: 평소에는 읽기 줄(이름·번호·전화 48), `편집`을 눌러야 입력칸과 삭제가 나옴, 삭제는 `confirm`. 빈 항목은 작은 줄
- [ ] **Step 3:** 환율: 원화 결과를 34로(입력보다 크게), 통화 선택·직접 입력·갱신·지우기 48
- [ ] **Step 4:** 준비물: 전환·분류 칩 48, 요약 압축, `sparkles` 아이콘 교체(`:232,301`), 길게 누르기 삭제는 유지하되 보이는 삭제 버튼 추가(확인 있음)
- [ ] **Step 5:** PASS, 웹에서 긴급 항목 추가 → 삭제 → 확인 대화상자 → 취소 시 남아 있음, `__audit()` 통과, `git status --short`

### Task 9: 기록·공유·여행 관리·장소·가져오기

**Files:** Modify `src/screens/{MemoScreen,MemoriesScreen,SharePlanScreen,SettingsScreen,PlaceInfoScreen,ImportShareScreen,RecordScreen,MoreScreen}.js`

- [ ] **Step 1:** `DONE`에 여덟 파일 추가 → FAIL
- [ ] **Step 2:** 메모 버튼 48(`:276,280`), 안내 문구 한 줄, 비활성 저장도 읽히게. 사진: 토큰·크기 적용
- [ ] **Step 3:** 공유: 링크 보내기를 주 버튼, 나머지 방식은 보조(기능은 모두 유지), "예전 방식"·`.sql`·"BEGIN/END" 문구를 사용자 말로
- [ ] **Step 4:** 설정: "서버" 줄 삭제(`:483`), 새 여행·닫기 48, 날짜 예시를 미래로. 장소 상세: 뒤로·링크 48, 현지 이름 20으로 크게. 가져오기: 토큰·크기
- [ ] **Step 5:** PASS, 각 화면 `__audit()` 통과, `git status --short`

### Task 10: 지도 주변 요소

**Files:** Modify `src/components/{MapSheet.native,MapSheet.web,MapStopList,MapHubMenuBadge,MapEmptyHint,ExploreMap.native}.js`, `src/screens/{MapScreen.native,MapScreen.web,NearbyScreen}.js`

- [ ] **Step 1:** `DONE`에 아홉 파일 추가 → FAIL. 지도 렌더러(`GoogleMap.web.js`, `PanMap.web.js`)는 핀·타일 색이라 제외한다
- [ ] **Step 2:** 날짜 이동·접기 48 + 접근성 이름 "이전 날"·"다음 날" (**native·web 둘 다**), "위아래로 당겨" 문구 삭제
- [ ] **Step 3:** 일정 없는 날 `MapStopList`는 "이 날은 일정이 없어요" 한 줄. 길찾기 48
- [ ] **Step 4:** 전환 스위치 48, 주변 탐색 결과 행에 `accessibilityRole="button"`, 분류 칩 48, API 이름 문구 삭제
- [ ] **Step 5:** PASS, 웹에서 지도 두 화면 `__audit()` 확인. 네이티브 파일은 "미확인"으로 기록, `git status --short`

### Task 11: 로그인·시작 화면과 정리

**Files:**
- Modify: `src/screens/{LoginScreen,ChangePasswordScreen}.js`, `src/components/AppSplash.js`, `src/Toast.js`, `src/ui.js`, `src/theme.js`, `mobile/CLAUDE.md`
- Delete: `src/components/{HeroArt,MoreMenuOverlay,ToolGrid,ToolStrip,MapSelectionBar}.js`, `assets/hero-sky.png`

- [ ] **Step 1:** `DONE`에 `LoginScreen.js`, `ChangePasswordScreen.js`, `AppSplash.js`, `App.js`, `src/Toast.js` 추가 → FAIL
- [ ] **Step 2:** 로그인: 일러스트·겹친 카드 제거, 제목·입력·버튼만 (입력 테두리 `control`). 나머지는 토큰·크기
- [ ] **Step 3:** 삭제 전 참조 0 확인 후 파일 삭제. `StackPage`의 `embed`와 `theme.js`의 참조 0인 별칭 삭제
- [ ] **Step 4:** `mobile/CLAUDE.md`를 새 탭 구조로 갱신 ("지도 탭은 탭바 숨김" 오류도 수정)
- [ ] **Step 5:** PASS, 웹에서 모든 탭·Stack 화면을 한 번씩 열어 콘솔 오류 0, `git status --short`

### Task 12 (선택): 저장 데이터가 있으면 바로 시작

사용자가 포함하기로 한 경우에만 한다.

**Files:** Modify `src/GuideContext.js:36-53`

- [ ] **Step 1:** `cached.trips.length > 0`이면 서버 갱신을 기다리지 않고 `setLoading(false)`. 갱신·오프라인 표시는 지금처럼 뒤에서 처리
- [ ] **Step 2:** 웹에서 `/rest/v1/` 응답이 오지 않게 하고 새로고침 → 시작 화면이 넘어가고 `오늘`이 보임. 캐시가 비면 지금처럼 기다림
- [ ] **Step 3:** 로그인 확인(`AuthContext`) 단계에서도 멈추는지 확인해 결과를 보고 (고치지 않음), `git status --short`

---

## 이번 계획에 없는 것

- 지출 기록 (설계 11절)
- 티켓 예약번호 전체 화면 보기, 사진 촬영 버튼 위치 변경, 회화 기본 문장
- 진단 8절: 오프라인 준비물 덮어쓰기, 지도 화면의 UTC 날짜, Wikipedia 오매칭
- 5단계(변경 전후 스크린샷 비교와 최종 접근성 확인)는 4단계 결과를 승인받은 뒤 진행한다. 네이티브 Android는 웹에서 확인할 수 없으므로 "미확인"으로 표시한다.
