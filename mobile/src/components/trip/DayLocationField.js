import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { dayPlaceLabel, tripDates } from '../../dayLocation';
import { Text } from '../../Text';
import { colors, formatDay, space, TOUCH, type } from '../../theme';
import { Icon } from '../../ui';
import { DayLocationSheet } from '../today/DayLocationSheet';

/**
 * 여행 등록·수정의 "날짜별 나라·도시". 여기서는 고친 날(edits, 날짜 → 값)만 모아 두고,
 * 실제 저장은 여행을 저장할 때 한다.
 */
export function DayLocationField({ startDate, endDate, savedDays, edits, tripCountry, onChange }) {
  const [openDate, setOpenDate] = useState(null);
  const saved = Object.fromEntries((savedDays || []).map((d) => [d.date, d]));
  const rows = tripDates(startDate, endDate).map(({ date, dayIndex }) => {
    const value = edits[date] || saved[date] || {};
    return { id: date, date, dayIndex, country: value.country || '', city: value.city || '' };
  });
  if (!rows.length) return null;

  return (
    <View style={styles.root}>
      <Text style={type.caption}>날짜별 나라·도시 (선택)</Text>
      <View>
        {rows.map((day) => {
          const label = dayPlaceLabel(day);
          return (
            <Pressable
              key={day.date}
              onPress={() => setOpenDate(day.date)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`DAY ${day.dayIndex} ${formatDay(day.date)}, ${label || '정하지 않음'}`}
            >
              <View style={styles.when}>
                <Text style={styles.day}>{`DAY ${day.dayIndex}`}</Text>
                <Text style={type.caption}>{formatDay(day.date)}</Text>
              </View>
              <Text style={[styles.place, !label && styles.empty]} numberOfLines={1}>
                {label || '정하지 않음'}
              </Text>
              <Icon name="chevron-forward" size={18} color={colors.sub} />
            </Pressable>
          );
        })}
      </View>
      <DayLocationSheet
        day={rows.find((d) => d.date === openDate) || null}
        tripCountry={tripCountry}
        saveLabel="이 날에 적용"
        onSave={(location) => onChange({ ...edits, [openDate]: location })}
        onClose={() => setOpenDate(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.xs, borderBottomWidth: 1, borderBottomColor: colors.hair },
  when: { minWidth: 96 },
  day: { fontSize: 15, fontWeight: '700', color: colors.cobalt },
  place: { flex: 1, textAlign: 'right', fontSize: 17, color: colors.ink },
  empty: { color: colors.sub },
  pressed: { opacity: 0.6 }
});
