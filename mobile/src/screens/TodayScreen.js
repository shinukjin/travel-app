import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { sortTripsForHome, useGuide } from '../GuideContext';
import { countryLabels } from '../countries';
import { summarize, totalLabels } from '../expenses';
import { clockFor, currenciesForTrip, currencyName, timezonesForTrip } from '../countryInfo';
import { dayTrip, destinationLabel } from '../dayLocation';
import { krwPer, loadFxRates } from '../fx';
import { navigatePlaceInfo } from '../placeInfo';
import { storage } from '../storage';
import { api } from '../api';
import { colors, space } from '../theme';
import { localDate, nextStop, pickClocks, pickDay, rateLine, revealOffset, ticketInfo, tripPhase } from '../today';
import { STACK_ROUTES } from '../tools';
import { useExpenses } from '../useExpenses';
import { ActionBar, EmptyState, Screen } from '../ui';
import PlacePicker from '../components/PlacePicker';
import { ScheduleEditor } from '../components/schedule/ScheduleEditor';
import { useScheduleDraft } from '../components/schedule/useScheduleDraft';
import { DayLocationSheet } from '../components/today/DayLocationSheet';
import { DayPlaceRow } from '../components/today/DayPlaceRow';
import { DayStrip } from '../components/today/DayStrip';
import { EmptyDay, Onboarding, RecapBlock } from '../components/today/PhaseBlocks';
import { Timeline } from '../components/today/Timeline';
import { TodayHeader } from '../components/today/TodayHeader';
import { TripTicket } from '../components/today/TripTicket';

const clockText = (c) => `${c.name} ${c.time}${c.short === '시차 없음' ? '' : ` (한국 ${c.short})`}`;

function openDirections(place) {
  const q = place?.nameLocal || place?.name;
  if (!q) return;
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`);
}

/** 오늘 — 첫 화면. 선택한 날의 일정과 여행 시기에 맞는 정보를 보여 준다 */
export default function TodayScreen() {
  const navigation = useNavigation();
  const { trip, trips, tripId, days, loading, offline, selectTrip, refresh } = useGuide();
  const editor = useScheduleDraft({ trip, days, refresh });
  const expenses = useExpenses(tripId);
  const [placeDayId, setPlaceDayId] = useState(null);

  const [now, setNow] = useState(() => new Date());
  const [pickedId, setPickedId] = useState(null);
  const [rates, setRates] = useState(null);
  const [counts, setCounts] = useState({ memos: 0, photos: 0 });

  const scrollRef = useRef(null);
  const viewHeight = useRef(null);
  const timelineY = useRef(null);
  const nextBox = useRef(null);
  const revealed = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setPickedId(null);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      refresh();
    }, [refresh])
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [saved, memos, media] = await Promise.all([loadFxRates(), storage.getMemos(), storage.getMedia()]);
        if (!active) return;
        setRates(saved);
        setCounts({
          memos: memos.filter((m) => m.tripId === tripId).length,
          photos: media.filter((m) => m.tripId === tripId).length
        });
      })();
      return () => {
        active = false;
      };
    }, [tripId])
  );

  // 편집 중의 뒤로 가기는 앱 종료가 아니라 편집 취소 (바뀐 게 있으면 버릴지 묻는다)
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || !editor.editing) return undefined;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        editor.cancel();
        return true;
      });
      return () => sub.remove();
    }, [editor.editing, editor.cancel])
  );

  const today = localDate(now);
  const nowHm = now.toTimeString().slice(0, 5);
  const phase = tripPhase(trip, today);
  const day = pickDay(days, pickedId, today, phase);
  const items = day?.items || [];
  const isToday = day?.date === today;
  const next = isToday ? nextStop(items, nowHm) : null;

  /** 첫 진입 때 다음 일정이 화면 밖이면 한 번만 그 위치로 스크롤 */
  function revealNext() {
    if (revealed.current || viewHeight.current == null || timelineY.current == null || nextBox.current == null) return;
    revealed.current = true;
    const { y, height } = nextBox.current;
    // 블록 아래에 여백 8
    const offset = revealOffset(timelineY.current + y, viewHeight.current, height + space.sm);
    if (offset) scrollRef.current?.scrollTo({ y: offset, animated: false });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.cobalt} />
      </View>
    );
  }

  const goNewTrip = () => navigation.navigate(STACK_ROUTES.settings, { newTrip: Date.now() });
  const goRecord = (section) => navigation.navigate(STACK_ROUTES.record, { section });

  if (!trip) {
    return (
      <Screen scroll>
        <Onboarding onCreate={goNewTrip} />
      </Screen>
    );
  }

  if (editor.editing) {
    return (
      <Screen scroll>
        <ScheduleEditor controller={editor} />
        <PlacePicker {...editor.picker} />
      </Screen>
    );
  }

  // 현지 시각·환율은 여행 중이거나 그날 나라를 골랐을 때 보여 준다
  const here = Boolean(day?.country);
  const local = dayTrip(trip, day);
  const showLocal = phase === 'during' || (here && phase !== 'after');
  const clocks =
    showLocal
      ? timezonesForTrip(local)
          .filter((z) => z.tz !== 'Asia/Seoul')
          .map((z) => {
            const clock = clockFor(z.tz, now);
            return clock && { ...clock, name: countryLabels(z.countries.join(',')) };
          })
          .filter(Boolean)
      : [];
  // 한 줄에 이으면 좁은 폰에서 "시/간" 처럼 끊겨서 항목마다 줄을 나눈다
  const clockLines = pickClocks(clocks, nowHm, phase).map(clockText).join('\n');

  const currency = currenciesForTrip(local)[0];
  const rate =
    showLocal && rates && currency
      ? rateLine({ code: currency, name: currencyName(currency), krw: krwPer(currency, rates), updatedAt: rates.updatedAt })
      : null;

  const places = new Set(days.flatMap((d) => (d.items || []).map((i) => i.place?.id).filter(Boolean))).size;

  const countries = countryLabels(trip.country);
  const info = ticketInfo(trip, today, { countries, clocks: clockLines, rate, here });

  const spent = (list, code = 'KRW') => totalLabels(summarize(list, expenses.rateOf).krw, code, expenses.rateOf(code)).main;
  const goExpense = (params) => navigation.navigate(STACK_ROUTES.expense, params);
  const money = day && {
    dayLabel: isToday ? '오늘 쓴 돈' : `DAY ${day.dayIndex} 쓴 돈`,
    day: spent(expenses.items.filter((x) => x.date === day.date), currency),
    total: spent(expenses.items, currenciesForTrip(trip)[0]),
    onPress: () => goExpense({ view: 'all' })
  };

  // 하단 줄은 할 일이 있을 때만 둔다. 편집은 긴급 옆 연필 버튼, 장소 추가는 빈 날 카드
  let footer = null;
  if (phase === 'during' && isToday) {
    footer = <ActionBar addLabel="오늘 기록" addIcon="create-outline" onAdd={() => goRecord('memo')} />;
  } else if (phase === 'after') {
    footer = <ActionBar addLabel="다음 여행 만들기" onAdd={goNewTrip} />;
  }

  return (
    <Screen
      scroll
      scrollRef={scrollRef}
      footer={footer}
      onLayout={(e) => {
        viewHeight.current = e.nativeEvent.layout.height;
        revealNext();
      }}
    >
      <View style={styles.top}>
        <TodayHeader
          title={trip.title}
          offline={offline}
          trips={sortTripsForHome(trips)}
          tripId={tripId}
          onSelectTrip={selectTrip}
          onEdit={day ? () => editor.start(day) : undefined}
          onExpense={day ? () => goExpense({ view: 'day', date: day.date }) : undefined}
          expenseLabel={day ? `DAY ${day.dayIndex} 지출` : undefined}
          onEmergency={() => navigation.navigate(STACK_ROUTES.emergency)}
        />
        <TripTicket
          from="서울"
          to={destinationLabel(trip, day, countries)}
          info={info}
          onPress={rate ? () => navigation.navigate(STACK_ROUTES.exchange) : undefined}
          pressLabel={rate ? `환율, ${rate}` : undefined}
          money={money}
        />
        {days.length ? <DayStrip days={days} selectedId={day?.id} todayStr={today} onSelect={setPickedId} /> : null}
        {day ? (
          <DayPlaceRow day={day} onPickPlace={() => setPlaceDayId(day.id)} />
        ) : null}
      </View>

      {phase === 'after' ? (
        <RecapBlock
          stats={[
            { label: '여행 일수', value: days.length },
            { label: '방문 장소', value: places },
            { label: '메모', value: counts.memos },
            { label: '사진', value: counts.photos }
          ]}
          onRecord={() => goRecord('memories')}
        />
      ) : null}

      {!day ? (
        <EmptyState
          message="여행 기간이 정해지면 날짜별 일정이 만들어져요."
          actionLabel="여행 기간 확인"
          onAction={() => navigation.navigate(STACK_ROUTES.settings, { editTripId: trip.id })}
        />
      ) : items.length ? (
        // 환율 줄이 늦게 끼어들면 타임라인 위치가 틀어지므로, 저장된 환율을 읽은 뒤에 그린다
        rates && (
          <View
            onLayout={(e) => {
              timelineY.current = e.nativeEvent.layout.y;
              revealNext();
            }}
          >
            <Timeline
              items={items}
              nowHm={isToday ? nowHm : null}
              next={next}
              onOpen={(item) => navigatePlaceInfo(navigation, item.place, item.note)}
              onDirections={openDirections}
              onNextLayout={(box) => {
                nextBox.current = box;
                revealNext();
              }}
            />
          </View>
        )
      ) : (
        <EmptyDay dayIndex={day.dayIndex} onAdd={() => editor.startWithPicker(day)} />
      )}

      <PlacePicker {...editor.picker} />
      <DayLocationSheet
        day={days.find((d) => d.id === placeDayId) || null}
        tripCountry={trip.country}
        onSave={async (location) => {
          await api.setDayLocation(placeDayId, location);
          await refresh();
        }}
        onClose={() => setPlaceDayId(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }
});
