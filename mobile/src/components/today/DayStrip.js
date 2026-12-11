import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLayout } from '../../layout';
import { Text } from '../../Text';
import { colors, formatDay, formatWeek, radius, space, TOUCH } from '../../theme';

/** 날짜 띠 — 하루가 "DAY n" 낱장 한 장. 선택한 날은 파란 머리, 오늘은 파란 테두리, 일정이 있는 날은 점. 도시를 고른 날은 아래에 도시 이름 */
export function DayStrip({ days, selectedId, todayStr, onSelect }) {
  const ref = useRef(null);
  const { textScale } = useLayout();
  const showCity = days.some((d) => d.city);
  const width = Math.max(TOUCH, (showCity ? 68 : 60) * textScale);
  const index = days.findIndex((d) => d.id === selectedId);
  // 선택한 날이 화면 가운데쯤 오게 한다
  const reveal = () => ref.current?.scrollTo({ x: Math.max(0, (index - 2) * (width + space.xs)), animated: false });

  useEffect(reveal, [selectedId, days.length, width]);

  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.wrap}
      onContentSizeChange={reveal}
    >
      {days.map((d) => {
        const on = d.id === selectedId;
        const isToday = d.date === todayStr;
        const count = (d.items || []).length;
        return (
          <Pressable
            key={d.id}
            onPress={() => onSelect(d.id)}
            style={({ pressed }) => [styles.day, { width }, (on || isToday) && styles.dayLine, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${d.dayIndex}일차 ${formatDay(d.date)}${d.city ? `, ${d.city}` : ''}${isToday ? ', 오늘' : ''}${count ? `, 일정 ${count}곳` : ', 일정 없음'}`}
          >
            <View style={[styles.head, on && styles.headOn]}>
              <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1}>{`DAY ${d.dayIndex}`}</Text>
            </View>
            <View style={[styles.body, on && styles.bodyOn]}>
              <Text style={styles.num}>{Number(d.date.split('-')[2])}</Text>
              <Text style={styles.week}>{formatWeek(d.date)}</Text>
              {showCity ? (
                <Text style={styles.city} numberOfLines={1}>
                  {d.city || ' '}
                </Text>
              ) : null}
              <View style={[styles.dot, count > 0 && styles.dotOn]} />
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 0 },
  row: { gap: space.xs },
  day: { borderRadius: radius.input, borderWidth: 1.5, borderColor: colors.hair, overflow: 'hidden' },
  dayLine: { borderColor: colors.cobalt },
  pressed: { opacity: 0.6 },
  head: { alignItems: 'center', paddingVertical: space.xs, backgroundColor: colors.soft },
  headOn: { backgroundColor: colors.cobalt },
  label: { fontSize: 13, fontWeight: '700', color: colors.sub },
  labelOn: { color: colors.onAccent },
  body: { flex: 1, alignItems: 'center', paddingBottom: space.xs, backgroundColor: colors.bg },
  bodyOn: { backgroundColor: colors.ticketSoft },
  num: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  week: { fontSize: 13, color: colors.sub },
  city: { fontSize: 13, fontWeight: '600', color: colors.cobalt, paddingHorizontal: space.xs },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  dotOn: { backgroundColor: colors.cobalt }
});
