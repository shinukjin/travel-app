import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { ExpenseSheet } from '../components/expense/ExpenseSheet';
import { StackPage } from '../components/StackPage';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { FanArt } from '../components/headerArt';
import { currenciesForTrip } from '../countryInfo';
import { dayTrip } from '../dayLocation';
import { categoryLabel, formatMoney, summarize, totalLabels } from '../expenses';
import { useGuide } from '../GuideContext';
import { Text } from '../Text';
import { colors, formatDay, space, type } from '../theme';
import { localDate } from '../today';
import { ActionBar, Chip, ListRow, SegmentSwitch } from '../ui';
import { useExpenses } from '../useExpenses';

const VIEWS = [
  { id: 'day', label: '일별' },
  { id: 'all', label: '전체' }
];

/** 카드 위 칸: 묶음 이름과 곁들임 */
function CardHead({ title, note }) {
  return (
    <View style={styles.cardHead}>
      <Text style={styles.cardTitle}>{title}</Text>
      {note ? <Text style={type.caption}>{note}</Text> : null}
    </View>
  );
}

/** 지출 — 일별 내역과 여행 전체 합계 */
export default function ExpenseScreen() {
  const route = useRoute();
  const { trip, tripId, days } = useGuide();
  const { items, pending, rateOf, save, remove } = useExpenses(tripId);
  const today = localDate(new Date());
  const [view, setView] = useState(route.params?.view || 'all');
  const [picked, setPicked] = useState(route.params?.date || null);
  const [target, setTarget] = useState(null);

  const date = picked || (days.find((d) => d.date === today) || days[0])?.date || today;
  // 일별에서는 그날 나라의 통화, 전체에서는 여행의 통화
  const dayInfo = view === 'day' ? days.find((d) => d.date === date) : null;
  const currency = (trip && currenciesForTrip(dayTrip(trip, dayInfo))[0]) || 'KRW';
  const totalOf = (krw) => totalLabels(krw, currency, rateOf(currency));
  const all = summarize(items, rateOf);
  const dayItems = items.filter((x) => x.date === date).sort((a, b) => (b.time || '').localeCompare(a.time || ''));

  // 상단 문장은 보고 있는 범위의 합계
  const shown = view === 'day' ? dayItems : items;
  const total = totalOf(view === 'day' ? summarize(dayItems, rateOf).krw : all.krw);
  const headline = shown.length ? `${view === 'day' ? '이날' : '모두'} ${total.main}\n썼어요` : '아직 쓴 돈이\n없어요';

  const add = () => setTarget({ date: view === 'day' ? date : today, withTime: date === today });
  const footer = trip ? <ActionBar addLabel="지출 적기" onAdd={add} /> : null;

  return (
    <StackPage contentStyle={styles.body} footer={footer}>
      <HeadlineHeader headline={headline} sub={shown.length ? total.sub : ''} trip={trip}>
        <FanArt icons={['card', 'receipt', 'cash']} />
      </HeadlineHeader>
      <View style={styles.head}>
        <SegmentSwitch options={VIEWS} value={view} onChange={setView} />
      </View>
      {pending ? (
        <Text style={type.caption}>{`아직 서버에 못 올린 지출 ${pending}건 — 연결되면 자동으로 올라가요`}</Text>
      ) : null}

      {view === 'day' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
            {days.map((d) => (
              <Chip key={d.id} label={`DAY ${d.dayIndex}`} selected={d.date === date} onPress={() => setPicked(d.date)} />
            ))}
          </ScrollView>
          {dayItems.length ? (
            <TicketCard
              top={<CardHead title={formatDay(date)} note={`${dayItems.length}건`} />}
              bottom={dayItems.map((x) => {
                const title = x.memo || categoryLabel(x.category);
                const money = formatMoney(x.amount, x.currency);
                return (
                  <ListRow
                    key={x.clientId}
                    title={title}
                    sub={[categoryLabel(x.category), x.time].filter(Boolean).join(', ')}
                    right={<Text style={styles.money}>{money}</Text>}
                    onPress={() => setTarget(x)}
                    accessibilityLabel={`${title}, ${money}, 고치기`}
                  />
                );
              })}
            />
          ) : (
            <EmptyCard icon="receipt-outline" title="이날은 지출이 없어요" message="아래 지출 적기로 남겨 두세요." />
          )}
        </>
      ) : (
        <>
          {all.byCategory.length ? (
            <TicketCard
              top={<CardHead title="분류별" />}
              bottom={
                <View style={styles.categories}>
                  {all.byCategory.map((c) => (
                    <View key={c.id} style={styles.category}>
                      <Text style={type.caption}>{c.label}</Text>
                      <Text style={styles.money}>{totalOf(c.krw).main}</Text>
                    </View>
                  ))}
                </View>
              }
            />
          ) : null}
          {all.byDate.length ? (
            <TicketCard
              top={<CardHead title="날짜별" />}
              bottom={all.byDate.map((d) => (
                <ListRow
                  key={d.date}
                  title={formatDay(d.date)}
                  sub={`${d.count}건`}
                  right={<Text style={styles.money}>{totalOf(d.krw).main}</Text>}
                  onPress={() => {
                    setPicked(d.date);
                    setView('day');
                  }}
                  accessibilityLabel={`${formatDay(d.date)}, ${d.count}건, ${totalOf(d.krw).main}`}
                />
              ))}
            />
          ) : (
            <EmptyCard icon="receipt-outline" title="아직 적은 지출이 없어요" message="아래 지출 적기로 남겨 두세요." />
          )}
        </>
      )}

      <ExpenseSheet
        target={target}
        tripId={tripId}
        days={days}
        currency={currency}
        rateOf={rateOf}
        onSave={save}
        onDelete={remove}
        onClose={() => setTarget(null)}
      />
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  head: { flexDirection: 'row', justifyContent: 'flex-end' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  chipRow: { flexGrow: 0 },
  chips: { gap: space.sm },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  category: { minWidth: 88 },
  money: { fontSize: 17, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] }
});
