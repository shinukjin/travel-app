# 모바일 UI 재구성 검증 (5단계)

- 검증일: 2026-12-11
- 대상: `mobile/` Expo 웹(8081) 미리보기
- 방법: 외부 접속을 막은 headless Chrome에 가짜 데이터를 넣고 화면을 열어 `docs/ui-screens/audit.js`로 측정. 서버에는 아무것도 보내지 않음
- **네이티브 Android는 확인하지 못했습니다.** 이 PC에 `adb`와 Android SDK가 없습니다.

## 1. 결과 요약

| 항목 | 기준 | 결과 |
|---|---|---|
| 터치 영역 | 48 이상 | 측정 44건에서 미달 0 |
| 접근성 이름 | 모든 컨트롤에 있음 | 미달 0 |
| 글씨 대비 | 4.5:1 이상 (`opacity` 반영) | 미달 0 |
| 모바일 테스트 | `node --test "mobile/test/*.test.mjs"` | 71개 통과, 실패 0 |

측정 44건: 화면 순회 21, 작성·공유·비밀번호·서버 무응답 11, 여행 전·후·없음과 좁은 폰(360×640) 10, 공유 가져오기 2.

### 누르는 횟수 (설계 2절 목표)

| 할 일 | 목표 | 결과 |
|---|---|---|
| 오늘 일정 | 0번 | 0번 (첫 화면) |
| 지도 · 티켓 · 회화 | 1번 | 1번 (하단 탭) |
| 긴급 연락처 | 1번 | 1번 (`오늘` 상단). 3절 1번 참고 |
| 환율 · 준비물 · 기록 | 2번 이내 | 2번 이내 |

## 2. 검증 중 고친 것

| 문제 | 원인 | 수정 |
|---|---|---|
| 좁은 폰에서 다음 일정이 화면 밖인데 자동 스크롤이 안 됨 | 환율 줄이 끼어들기 전의 위치로 판단했고, 보이는 높이를 창 높이로 추정함 | 환율을 읽은 뒤 타임라인을 그리고, `ScrollView` 실측 높이를 씀 (`TodayScreen.js`) |
| 현지 시각이 "시/간"에서 줄바꿈됨 | 날짜 순서와 시각 2개를 한 문장으로 이음 | 항목마다 한 줄 (`TodayScreen.js`) |
| 공유 가져오기의 "들어 있지 않아요"가 2.02:1 | 비활성 줄 전체를 `opacity`로 흐리게 함 | 제목만 보조 글씨색 (`ImportShareScreen.js`) |

측정 도구도 두 곳을 고쳤습니다. `opacity`를 반영해 대비를 계산하고, 48 이상인 줄 안의 스위치는 미달로 세지 않습니다.

## 3. 남은 문제 (안 고침)

1. 좁은 폰에서 자동 스크롤이 되면 상단의 `긴급` 버튼이 화면 위로 올라갑니다. 위로 밀거나 `더보기` → 긴급(2번)으로 열어야 합니다.
2. 오프라인에서 `장소 추가`를 열면 약 7초 뒤 "아직 내 장소가 없어요"가 나옵니다. 장소 목록이 기기에 저장되지 않기 때문입니다.
3. 지도 화면과 `GuideContext`의 "오늘" 판정은 UTC 날짜입니다 (진단 8절, 이번 범위 밖).
4. 웹 미리보기에서는 `Alert` 확인창(삭제·로그아웃 일부)이 동작하지 않습니다 (기존 동작).

## 4. 실기기에서 확인할 것

- 준비물·긴급·일정 편집에서 키보드가 올라올 때 입력칸과 하단 버튼이 가려지지 않는지
- 상태 표시줄·하단 안전 영역, 글자 크기를 키웠을 때 잘림
- `오늘` 첫 진입 자동 스크롤
- 일정 지도의 핀과 바텀시트 끌기
- 긴급 전화 걸기, 티켓 복사·공유
- 비행기 모드에서 앱 다시 켜기 (로그인 유지, 저장된 일정 표시)
- TalkBack: 공유 화면의 스위치 줄이 두 번 읽히는지

## 5. 전후 비교

전 스크린샷은 출발 54일 전의 실제 데이터(일정 0곳), 후 스크린샷은 여행 2일째의 가짜 데이터입니다. 내용이 아니라 구조와 모양을 비교합니다. 후 스크린샷의 지도는 외부 접속을 막아 비어 있습니다.

| 화면 (전 → 후) | 전 | 후 |
|---|---|---|
| 홈 → 오늘 (여행 중) | <img src="ui-screens/before/01-home.png" width="240"> | <img src="ui-screens/after/01-today.png" width="240"> |
| 일정 → 오늘 (여행 중) | <img src="ui-screens/before/02-travel-schedule.png" width="240"> | <img src="ui-screens/after/01-today.png" width="240"> |
| 일정 편집 → 일정 편집 | <img src="ui-screens/before/17-schedule-edit.png" width="240"> | <img src="ui-screens/after/02-today-edit.png" width="240"> |
| 장소 추가 → 장소 추가 | <img src="ui-screens/before/16-place-picker.png" width="240"> | <img src="ui-screens/after/03-place-picker.png" width="240"> |
| 티켓 → 티켓 | <img src="ui-screens/before/04-travel-voucher.png" width="240"> | <img src="ui-screens/after/05-voucher.png" width="240"> |
| 티켓 작성 → 티켓 작성 | <img src="ui-screens/before/15-voucher-compose.png" width="240"> | <img src="ui-screens/after/23-voucher-compose.png" width="240"> |
| 회화 → 회화 | <img src="ui-screens/before/11-tools-phrase.png" width="240"> | <img src="ui-screens/after/06-phrase.png" width="240"> |
| 일정 지도 → 일정 지도 | <img src="ui-screens/before/06-map-schedule.png" width="240"> | <img src="ui-screens/after/07-map.png" width="240"> |
| 주변 탐색 → 주변 탐색 | <img src="ui-screens/before/07-map-nearby.png" width="240"> | <img src="ui-screens/after/08-nearby.png" width="240"> |
| 환율 → 환율 | <img src="ui-screens/before/10-tools-exchange.png" width="240"> | <img src="ui-screens/after/10-exchange.png" width="240"> |
| 긴급 → 긴급 | <img src="ui-screens/before/12-tools-emergency.png" width="240"> | <img src="ui-screens/after/11-emergency.png" width="240"> |
| 메모 → 기록 → 메모 | <img src="ui-screens/before/08-record-memo.png" width="240"> | <img src="ui-screens/after/13-memo.png" width="240"> |
| 사진 → 기록 → 사진 | <img src="ui-screens/before/09-record-photos.png" width="240"> | <img src="ui-screens/after/14-photos.png" width="240"> |
| 준비 → 준비물 | <img src="ui-screens/before/03-travel-packing.png" width="240"> | <img src="ui-screens/after/15-packing.png" width="240"> |
| 공유 → 일정 공유 | <img src="ui-screens/before/05-travel-share.png" width="240"> | <img src="ui-screens/after/17-share.png" width="240"> |
| 설정 → 여행 관리·설정 | <img src="ui-screens/before/13-tools-settings.png" width="240"> | <img src="ui-screens/after/19-settings.png" width="240"> |
| 여행 작성 → 새 여행 | <img src="ui-screens/before/14-trip-sheet.png" width="240"> | <img src="ui-screens/after/20-trip-sheet.png" width="240"> |

### 새 상태 화면

| 여행 전 | 여행 후 | 여행 없음 | 좁은 폰 (360×640) |
|---|---|---|---|
| <img src="ui-screens/after/30-before-trip.png" width="240"> | <img src="ui-screens/after/31-after-trip.png" width="240"> | <img src="ui-screens/after/32-no-trip.png" width="240"> | <img src="ui-screens/after/40-small-today.png" width="240"> |
