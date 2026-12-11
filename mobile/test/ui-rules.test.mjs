/** 화면 코드 규칙 — UI를 고친 파일을 DONE에 추가한다. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const DONE = [
  'src/ui.js',
  'src/components/StackPage.js',
  'src/components/AppTabBar.js',
  'src/components/schedule/ScheduleEditor.js',
  'src/components/PlacePicker.js',
  'src/screens/TodayScreen.js',
  'src/components/today/TodayHeader.js',
  'src/components/today/DayStrip.js',
  'src/components/today/TripTicket.js',
  'src/Text.js',
  'src/components/today/Timeline.js',
  'src/components/today/PhaseBlocks.js',
  'src/screens/VoucherScreen.js',
  'src/screens/PhraseScreen.js',
  'src/screens/EmergencyScreen.js',
  'src/screens/ExchangeScreen.js',
  'src/screens/PackingScreen.js',
  'src/screens/MemoScreen.js',
  'src/screens/MemoriesScreen.js',
  'src/screens/SharePlanScreen.js',
  'src/screens/SettingsScreen.js',
  'src/screens/PlaceInfoScreen.js',
  'src/screens/ImportShareScreen.js',
  'src/screens/RecordScreen.js',
  'src/screens/MoreScreen.js',
  'src/components/MapSheet.native.js',
  'src/components/MapSheet.web.js',
  'src/components/MapStopList.js',
  'src/components/MapHubMenuBadge.js',
  'src/components/MapEmptyHint.js',
  'src/components/ExploreMap.native.js',
  'src/components/ExploreMap.web.js',
  'src/screens/MapScreen.native.js',
  'src/screens/MapScreen.web.js',
  'src/screens/NearbyScreen.js',
  'src/screens/LoginScreen.js',
  'src/screens/ChangePasswordScreen.js',
  'src/components/AppSplash.js',
  'App.js',
  'src/Toast.js',
  'src/screens/ExpenseScreen.js',
  'src/components/today/DayPlaceRow.js',
  'src/components/today/DayLocationSheet.js',
  'src/components/trip/DayLocationField.js',
  'src/components/ExitGuard.js',
  'src/components/TicketCard.js',
  'src/components/voucher/VoucherHeader.js',
  'src/components/voucher/VoucherFiles.js',
  'src/components/phrase/PhraseHeader.js',
  'src/components/HeadlineHeader.js',
  'src/components/headerArt.js',
  'src/components/expense/ExpenseSheet.js'
];

const SIZES = new Set([13, 15, 17, 20, 26, 34]);

for (const file of DONE) {
  test(file, () => {
    const src = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.deepEqual(src.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\(|'white'|"white"/g) ?? [], [], '색 직접 사용');
    assert.deepEqual(
      [...src.matchAll(/fontSize: *([\d.]+)/g)].map((m) => +m[1]).filter((n) => !SIZES.has(n)),
      [],
      '글자 크기'
    );
    assert.doesNotMatch(src, /borderStyle: *'dashed'/);
    assert.doesNotMatch(src, /도구 (탭|→)|여행 탭|어드민|Supabase["']|Places API|\.sql|예전 방식/);
  });
}
