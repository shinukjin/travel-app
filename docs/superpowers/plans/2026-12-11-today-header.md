# 오늘 화면 상단 + 기기별 크기 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. 체크박스로 진행을 표시한다.

**Goal:** 오늘 화면 상단을 A안으로 바꾸고, 창 폭에 따라 글자·아이콘 크기를 조절한다.

**Architecture:** 배율 계산은 의존성 없는 `src/scale.js`, 적용은 공통 `Text`·`Icon` 한 곳에서 한다. 오늘 화면은 `TodayHeader` + 새 `DayRow` 로 나눈다.

**Tech Stack:** Expo / React Native, `node --test`

**Spec:** `docs/superpowers/specs/2026-12-11-today-header-design.md`

## Global Constraints

- 배율: 폭 400 미만 1.0, 400–599 1.08, 600 이상 1.2. 휴대폰 글자 설정은 1.3배까지
- 색·글자 크기는 `theme.js` 토큰, 터치 영역 48 이상
- 커밋하지 않는다 (사용자 요청 시에만)

## Review Focus

- 글자 설정을 크게 한 폰: 시각 열(`12:33`)이 두 줄로 꺾이지 않아야 한다
- `fontSize` 없는 중첩 `Text`: 부모 크기를 그대로 물려받아야 한다
- 여행 기간이 없는 여행: 상단이 깨지지 않고 준비물에 들어갈 수 있어야 한다
- 일정 없는 날(여행 중 오늘): `장소 추가`와 `오늘 기록` 둘 다 가능해야 한다
- 다른 날을 골라 봐도 첫 줄 `N일째`는 오늘 기준이어야 한다

---

### Task 1: 배율

**Files:** Create `mobile/src/scale.js`, `mobile/test/scale.test.mjs`; Modify `mobile/src/layout.js`, `mobile/src/Text.js`, `mobile/src/ui.js`(Icon), `mobile/src/components/AppTabBar.js`

**Interfaces:** Produces `uiScale(width): number`, `textBoxScale(width, fontScale): number`, `scaleText(flatStyle, s): object`; `useLayout()` 에 `scale`, `textScale`

- [ ] 실패하는 테스트 → 확인 → 구현 → 통과

### Task 2: 상단

**Files:** Modify `mobile/src/today.js`, `mobile/src/components/today/{TodayHeader,DayStrip,Timeline,PhaseBlocks}.js`, `mobile/src/screens/TodayScreen.js`; Create `mobile/src/components/today/DayRow.js`; Test `mobile/test/today.test.mjs`, `ui-rules.test.mjs`

**Interfaces:** Produces `tripStatus(trip, today): string | null` (`D-30` / `2일째` / `완료`); `<DayRow day chip={{icon,label,accessibilityLabel,onPress}} onEdit />`

- [ ] `tripStatus` 테스트 → 구현
- [ ] 상단·날짜 줄·하단 줄 교체, 고정 크기에 `textScale` 적용

### Task 3: 확인

**Files:** Modify `mobile/src/screens/SettingsScreen.js`(`화면 크기` 줄), `mobile/CLAUDE.md`

- [ ] `node --test "mobile/test/*.test.mjs"` 통과
- [ ] 웹 미리보기 384×832, 416×657, 704×933 캡처
