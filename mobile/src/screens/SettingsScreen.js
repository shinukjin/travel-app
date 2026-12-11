import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sortTripsForHome, useGuide } from '../GuideContext';
import { PINNED, countryFlag, countryLabel, countryLabels, parseCountries, searchCountries } from '../countries';
import { colors, formatRange, radius, space, type } from '../theme';
import { ActionBar, BackHeader, Button, Chip, Icon, Screen } from '../ui';
import { useToast } from '../Toast';
import { TAB_ROUTES } from '../tools';
import { api } from '../api';
import { APP_VERSION_LABEL } from '../appVersion';
import { useAuth } from '../AuthContext';
import { useLayout } from '../layout';
import ChangePasswordScreen from './ChangePasswordScreen';
import { DayLocationField } from '../components/trip/DayLocationField';
import { clearGuideCache, refreshGuideCache } from '../sync';

const DAY_MS = 86400000;

const emptyForm = () => ({ id: null, title: '', destination: '', country: '', startDate: '', endDate: '', placeEdits: {} });

/** 숫자만 입력해도 2027-05-01 형태로 만든다 */
function formatDateInput(text) {
  const d = String(text ?? '').replace(/\D/g, '').slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/** 박수·일수 요약: "6박 7일" */
function durationText(start, end) {
  const a = parseDate(start);
  const b = parseDate(end);
  if (!a || !b || b < a) return '';
  const days = Math.round((b - a) / DAY_MS) + 1;
  return days === 1 ? '당일치기' : `${days - 1}박 ${days}일`;
}

/** 여행이 이 개수보다 많아지면 검색창을 보여 주고, 다녀온 여행이 이 개수보다 많으면 접어 둔다 */
const SEARCH_FROM = 5;
const DONE_OPEN_MAX = 3;

/** 날짜 입력 예시 */
const EXAMPLE_START = '2027-05-01';
const EXAMPLE_END = '2027-05-07';

function tripState(trip) {
  const a = parseDate(trip.startDate);
  const b = parseDate(trip.endDate);
  if (!a || !b) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (today < a) return { text: `D-${Math.round((a - today) / DAY_MS)}`, tone: 'soon' };
  if (today > b) return { text: '완료', tone: 'done' };
  return { text: '여행 중', tone: 'live' };
}

/* ---------- 여행 편집 시트 ---------- */

function TripSheet({ visible, form, setForm, savedDays, saving, onSave, onDelete, onClose }) {
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const isEdit = form.id != null;
  const codes = parseCountries(form.country);
  const duration = durationText(form.startDate, form.endDate);

  useEffect(() => {
    if (!visible) {
      setAdding(false);
      setQuery('');
    }
  }, [visible]);

  const patch = (key, value) => setForm((cur) => ({ ...cur, [key]: value }));

  function toggleCountry(code) {
    const next = codes.includes(code) ? codes.filter((c) => c !== code) : [...codes, code];
    patch('country', next.join(','));
    setQuery('');
    setAdding(false);
  }

  const suggestions = (query.trim() ? searchCountries(query) : PINNED.map((code) => ({ code, name: countryLabel(code) })))
    .filter((item) => !codes.includes(item.code))
    .slice(0, 8);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.sheet, { paddingTop: Math.max(insets.top, space.md), paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <View style={styles.sheetHead}>
          <Pressable onPress={onClose} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="닫기">
            <Icon name="close" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.sheetTitle}>{isEdit ? '여행 수정' : '새 여행'}</Text>
          <View style={styles.sheetClose} />
        </View>

        <ScrollView style={styles.flex1} contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <Text style={styles.label}>여행 이름</Text>
            <TextInput style={styles.input} value={form.title} onChangeText={(v) => patch('title', v)} placeholder="예: 유럽 신혼여행" placeholderTextColor={colors.sub} />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>도시·지역 (선택)</Text>
            <TextInput style={styles.input} value={form.destination} onChangeText={(v) => patch('destination', v)} placeholder="예: 도시나 지역 이름" placeholderTextColor={colors.sub} />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>국가</Text>
            <View style={styles.chips}>
              {codes.map((code) => (
                <Chip key={code} label={countryLabel(code)} icon="close" selected onPress={() => toggleCountry(code)} accessibilityLabel={`${countryLabel(code)} 제거`} />
              ))}
              <Chip label={adding ? '닫기' : '국가 추가'} icon={adding ? 'close' : 'add'} onPress={() => setAdding((v) => !v)} />
            </View>
            {adding ? (
              <View style={styles.countryBox}>
                <TextInput style={styles.input} value={query} onChangeText={setQuery} placeholder="국가 검색" placeholderTextColor={colors.sub} autoFocus />
                <View style={styles.chips}>
                  {suggestions.map((item) => (
                    <Chip key={item.code} label={`${countryFlag(item.code)} ${item.name}`} onPress={() => toggleCountry(item.code)} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>여행 기간</Text>
              {duration ? <Text style={styles.duration}>{duration}</Text> : null}
            </View>
            <View style={styles.dates}>
              <View style={styles.dateBox}>
                <Text style={styles.dateLabel}>출발</Text>
                <TextInput
                  style={styles.dateInput}
                  value={form.startDate}
                  onChangeText={(v) => patch('startDate', formatDateInput(v))}
                  placeholder={`예: ${EXAMPLE_START}`}
                  accessibilityLabel="출발일"
                  placeholderTextColor={colors.sub}
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>
              <Icon name="arrow-forward" size={16} color={colors.sub} />
              <View style={styles.dateBox}>
                <Text style={styles.dateLabel}>도착</Text>
                <TextInput
                  style={styles.dateInput}
                  value={form.endDate}
                  onChangeText={(v) => patch('endDate', formatDateInput(v))}
                  placeholder={`예: ${EXAMPLE_END}`}
                  accessibilityLabel="도착일"
                  placeholderTextColor={colors.sub}
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>
            </View>
            <Text style={styles.hint}>숫자만 입력하면 하이픈이 자동으로 들어가요. 기간만큼 일차별 일정 칸이 만들어져요.</Text>
          </View>

          <DayLocationField
            startDate={form.startDate}
            endDate={form.endDate}
            savedDays={savedDays}
            edits={form.placeEdits}
            tripCountry={form.country}
            onChange={(next) => patch('placeEdits', next)}
          />

          {isEdit ? <Button label="이 여행 삭제" icon="trash-outline" variant="danger" onPress={onDelete} /> : null}
        </ScrollView>

        <Button label={saving ? '저장 중…' : isEdit ? '저장' : '여행 만들기'} onPress={onSave} disabled={saving} />
      </View>
    </Modal>
  );
}

/* ---------- 설정 화면 ---------- */

function Row({ icon, label, value, onPress, danger, last }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && onPress && styles.rowPressed]} accessibilityRole={onPress ? 'button' : 'text'}>
      <Icon name={icon} size={22} color={danger ? colors.danger : colors.ink} />
      <Text style={[styles.rowLabel, danger && styles.rowDanger]}>{label}</Text>
      {value ? (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {onPress && !danger ? <Icon name="chevron-forward" size={18} color={colors.sub} /> : null}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { data, trips, refresh: refreshGuide, offline, selectTrip } = useGuide();
  const { user, signOut } = useAuth();
  const layout = useLayout();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  // 결과 안내는 잠깐 떴다가 저절로 사라지는 알림으로 보여 준다
  const toast = useToast();
  const setStatus = (message) => {
    if (message) toast.show(message);
  };
  const [tripQuery, setTripQuery] = useState('');
  const [doneOpen, setDoneOpen] = useState(null); // null = 자동(많으면 접힘)

  // 진행 중·예정은 가까운 순으로 위에, 완료는 아래로(최근에 다녀온 순) — 홈의 여행 선택과 같은 순서
  const q = tripQuery.trim().toLowerCase();
  const matches = (t) =>
    !q || [t.title, t.destination, countryLabels(t.country)].some((v) => String(v || '').toLowerCase().includes(q));
  const ordered = sortTripsForHome(trips).filter(matches);
  const isDone = (t) => tripState(t)?.tone === 'done';
  const activeTrips = ordered.filter((t) => !isDone(t));
  const doneTrips = ordered.filter(isDone);
  // 다녀온 여행이 DONE_OPEN_MAX 개 이하면 펼치고, 더 많으면 접어 둔다. 검색 중에는 항상 펼친다
  const doneExpanded = Boolean(q) || (doneOpen === null ? doneTrips.length <= DONE_OPEN_MAX : doneOpen);

  function renderTrip(trip) {
    const state = tripState(trip);
    const duration = durationText(trip.startDate, trip.endDate);
    return (
      <Pressable key={trip.id} onPress={() => openEdit(trip)} style={({ pressed }) => [styles.trip, pressed && styles.rowPressed]} accessibilityRole="button" accessibilityLabel={`${trip.title} 수정`}>
        <Text style={styles.flag}>{parseCountries(trip.country).slice(0, 1).map(countryFlag).join('') || '🌍'}</Text>
        <View style={styles.flex1}>
          <Text style={styles.tripTitle} numberOfLines={1}>
            {trip.title}
          </Text>
          <Text style={styles.tripMeta} numberOfLines={1}>
            {[trip.destination || countryLabels(trip.country), formatRange(trip.startDate, trip.endDate), duration].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {state ? (
          <View style={[styles.stateTag, state.tone === 'live' && styles.stateLive, state.tone === 'done' && styles.stateDone]}>
            <Text style={[styles.stateText, state.tone === 'live' && styles.stateTextLive]}>{state.text}</Text>
          </View>
        ) : null}
        <Icon name="chevron-forward" size={18} color={colors.sub} />
      </Pressable>
    );
  }

  function openNew() {
    setForm(emptyForm());
    setSheetOpen(true);
  }

  function openEdit(trip) {
    setForm({
      id: trip.id,
      title: trip.title || '',
      destination: trip.destination || '',
      country: trip.country || '',
      startDate: trip.startDate || '',
      endDate: trip.endDate || '',
      placeEdits: {}
    });
    setSheetOpen(true);
  }

  // 오늘 화면의 "여행 만들기" 안내에서 들어오면 새 여행 시트를 바로 연다
  useEffect(() => {
    if (route.params?.newTrip) openNew();
  }, [route.params?.newTrip]);

  // 다른 화면의 "편집" 진입 (editTripId)
  useEffect(() => {
    const id = route.params?.editTripId;
    if (!id) return;
    const trip = trips.find((t) => t.id === id);
    if (trip) openEdit(trip);
  }, [route.params?.editTripId, trips.length]);

  /** 화면에서 고친 날만 저장한다 */
  async function saveDayLocations(tripId, edits) {
    if (!Object.keys(edits).length) return;
    for (const day of await api.schedules(tripId)) {
      if (edits[day.date]) await api.setDayLocation(day.id, edits[day.date]);
    }
  }

  async function save() {
    const start = parseDate(form.startDate);
    const end = parseDate(form.endDate);
    if (!form.title.trim()) return Alert.alert('여행 이름을 입력해 주세요.');
    if (!parseCountries(form.country).length) return Alert.alert('국가를 하나 이상 선택해 주세요.');
    if (!start || !end) return Alert.alert('날짜를 확인해 주세요', `출발·도착일을 ${EXAMPLE_START} 형식으로 입력해 주세요.`);
    if (end < start) return Alert.alert('도착일이 출발일보다 빨라요', '기간을 다시 확인해 주세요.');
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        country: form.country,
        destination: form.destination.trim(),
        startDate: form.startDate,
        endDate: form.endDate
      };
      const isNew = !form.id;
      let created = null;
      if (form.id) await api.updateTrip(form.id, body);
      else created = await api.createTrip(body);
      // 날짜 칸은 여행을 저장해야 생기므로 위치는 그다음에 넣는다
      try {
        await saveDayLocations(form.id || created.id, form.placeEdits);
      } catch (error) {
        Alert.alert('여행은 저장했어요', `날짜별 위치는 저장하지 못했어요. ${error.message || ''}`);
      }
      setSheetOpen(false);
      setStatus(isNew ? '새 여행을 만들었어요.' : '여행 정보를 저장했어요.');
      await refreshGuide();
      // 새 여행을 만들었다면 바로 일정 등록 화면으로 안내한다 (탭을 새로 쌓지 않고 되돌아간다)
      if (isNew && created?.id) {
        selectTrip(created.id);
        navigation.popTo('Tabs', { screen: TAB_ROUTES.today });
      }
    } catch (error) {
      Alert.alert('저장 실패', error.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(`'${form.title || '이 여행'}' 삭제`, '일정·준비물·티켓·회화가 모두 함께 삭제돼요. 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteTrip(form.id);
            setSheetOpen(false);
            setStatus('여행을 삭제했어요.');
            await refreshGuide();
          } catch (error) {
            Alert.alert('삭제 실패', error.message);
          }
        }
      }
    ]);
  }

  function confirmSignOut() {
    Alert.alert('로그아웃', '이 기기에 저장된 여행 복사본은 지워져요. 서버 데이터는 그대로예요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: async () => {
          await clearGuideCache();
          await signOut();
        }
      }
    ]);
  }

  async function syncNow() {
    if (syncing) return;
    setSyncing(true);
    setStatus('');
    try {
      await refreshGuideCache();
      await refreshGuide();
      setStatus('서버에서 최신 데이터를 불러왔어요.');
    } catch (error) {
      Alert.alert('동기화 실패', error.message || '네트워크 연결을 확인해 주세요.');
    } finally {
      setSyncing(false);
    }
  }

  function wipeCache() {
    Alert.alert('이 기기의 저장 데이터 비우기', '기기에 저장된 여행 복사본만 지워요. 서버 데이터는 그대로예요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '비우기',
        style: 'destructive',
        onPress: async () => {
          await clearGuideCache();
          await refreshGuide();
          setStatus('이 기기의 저장 데이터를 비웠어요.');
        }
      }
    ]);
  }

  return (
    <Screen scroll tabBar={false} contentStyle={styles.body} footer={<ActionBar addLabel="새 여행" onAdd={openNew} />}>
      <BackHeader title="여행 관리·설정" />

      <Text style={styles.sectionTitle}>내 여행</Text>

      {trips.length > SEARCH_FROM ? (
        <View style={styles.tripSearch}>
          <Icon name="search" size={18} color={colors.sub} />
          <TextInput
            style={styles.tripSearchInput}
            value={tripQuery}
            onChangeText={setTripQuery}
            placeholder="여행 이름·나라·도시 검색"
            placeholderTextColor={colors.sub}
          />
          {tripQuery ? (
            <Pressable onPress={() => setTripQuery('')} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="검색어 지우기">
              <Icon name="close-circle" size={20} color={colors.sub} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {trips.length ? (
        <>
          {activeTrips.map(renderTrip)}

          {/* 다녀온 여행 — 아래로, 최근에 다녀온 순. 많으면 접어 둔다 */}
          {doneTrips.length ? (
            <>
              <Pressable
                onPress={() => setDoneOpen(!doneExpanded)}
                disabled={Boolean(q)}
                style={styles.doneHead}
                accessibilityRole="button"
                accessibilityState={{ expanded: doneExpanded }}
              >
                <Text style={styles.doneTitle}>다녀온 여행</Text>
                <Text style={styles.doneCount}>{doneTrips.length}</Text>
                <View style={styles.flex1} />
                {q ? null : <Icon name={doneExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.sub} />}
              </Pressable>
              {doneExpanded ? doneTrips.map(renderTrip) : null}
            </>
          ) : null}

          {q && !activeTrips.length && !doneTrips.length ? <Text style={styles.noTrip}>검색 결과가 없어요.</Text> : null}
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={type.body}>아직 등록된 여행이 없어요. 이름·국가·기간만 입력하면 일차별 일정 칸이 만들어져요.</Text>
        </View>
      )}

      <Text style={[styles.sectionTitle, styles.sectionGap]}>데이터</Text>
      <View style={styles.group}>
        <Row icon="cloud-download-outline" label={syncing ? '불러오는 중…' : '서버에서 새로 불러오기'} value={offline ? '오프라인' : ''} onPress={syncNow} />
        <Row icon="trash-outline" label="이 기기의 저장 데이터 비우기" onPress={wipeCache} danger last />
      </View>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>계정</Text>
      <View style={styles.group}>
        <Row icon="person-circle-outline" label="로그인 계정" value={user?.email || ""} />
        <Row icon="key-outline" label="비밀번호 변경" onPress={() => setPwOpen(true)} />
        <Row icon="log-out-outline" label="로그아웃" onPress={confirmSignOut} danger last />
      </View>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>정보</Text>
      <View style={styles.group}>
        <Row icon="phone-portrait-outline" label="사진 원본" value="이 기기에만 저장" />
        <Row icon="information-circle-outline" label="앱 버전" value={APP_VERSION_LABEL} />
        <Row icon="resize-outline" label="화면 크기" value={`${Math.round(layout.width)}×${Math.round(layout.height)} · 글자 ${layout.scale}배`} last />
      </View>

      <Modal visible={pwOpen} animationType="slide" onRequestClose={() => setPwOpen(false)}>
        <ChangePasswordScreen
          onClose={() => setPwOpen(false)}
          onDone={() => {
            setPwOpen(false);
            setStatus('비밀번호를 변경했어요.');
          }}
        />
      </Modal>

      <TripSheet visible={sheetOpen} form={form} setForm={setForm} savedDays={data.schedules[form.id] || []} saving={saving} onSave={save} onDelete={confirmDelete} onClose={() => setSheetOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.sm },
  flex1: { flex: 1 },
  sectionTitle: { ...type.section },
  sectionGap: { marginTop: space.lg },
  trip: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.hair },
  tripSearch: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.md, minHeight: 48, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control },
  tripSearchInput: { flex: 1, alignSelf: 'stretch', minHeight: 48, fontSize: 17, color: colors.ink },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  doneHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48 },
  doneTitle: { fontSize: 15, fontWeight: '700', color: colors.sub },
  doneCount: { ...type.caption },
  noTrip: { ...type.meta, paddingVertical: space.lg },
  flag: { fontSize: 26 },
  tripTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
  tripMeta: { ...type.caption, marginTop: 2 },
  stateTag: { paddingHorizontal: space.sm, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.soft },
  stateLive: { backgroundColor: colors.next },
  stateDone: { backgroundColor: colors.soft },
  stateText: { fontSize: 13, fontWeight: '700', color: colors.cobalt },
  stateTextLive: { color: colors.ink },
  empty: { gap: space.lg, paddingVertical: space.lg, alignItems: 'flex-start' },
  group: { borderTopWidth: 1, borderTopColor: colors.hair, borderBottomWidth: 1, borderBottomColor: colors.hair },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.hair },
  rowPressed: { backgroundColor: colors.soft },
  rowLabel: { flex: 1, fontSize: 17, color: colors.ink },
  rowDanger: { color: colors.danger },
  rowValue: { flexShrink: 1, maxWidth: '50%', fontSize: 13, color: colors.sub },

  sheet: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg, gap: space.md },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetClose: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { ...type.section },
  sheetBody: { gap: space.xl, paddingBottom: space.xl },
  field: { gap: space.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...type.caption },
  duration: { fontSize: 13, fontWeight: '700', color: colors.cobalt },
  input: { minHeight: 52, paddingHorizontal: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 17, color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  countryBox: { gap: space.sm },
  dates: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  dateBox: { flex: 1, gap: 4 },
  dateLabel: { ...type.caption },
  dateInput: { minHeight: 52, paddingHorizontal: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  hint: { ...type.caption }
});
