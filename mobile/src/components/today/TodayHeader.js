import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLayout } from '../../layout';
import { Text } from '../../Text';
import { colors, space, TOUCH, type } from '../../theme';
import { Chip, Icon, shortTitle } from '../../ui';

/** 제목 · 수정 · 지출 · 긴급. 여행이 2개 이상일 때만 제목을 눌러 바꾼다 */
export function TodayHeader({ title, offline, trips, tripId, onSelectTrip, onEdit, onExpense, expenseLabel, onEmergency }) {
  const [open, setOpen] = useState(false);
  const { scale } = useLayout();
  const many = trips?.length > 1;
  // 아이콘 사이를 좁히려고 폭만 40 으로 줄인다 (높이는 48)
  const box = { width: 40 * scale, height: TOUCH * scale };

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <Pressable
          onPress={() => setOpen((v) => !v)}
          disabled={!many}
          style={({ pressed }) => [styles.title, pressed && styles.pressed]}
          accessibilityRole={many ? 'button' : 'header'}
          accessibilityState={many ? { expanded: open } : undefined}
          accessibilityLabel={many ? `${title}, 여행 바꾸기` : title}
        >
          <Text style={styles.text} numberOfLines={2}>
            {title}
          </Text>
          {many ? <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.sub} /> : null}
        </Pressable>
        {offline ? (
          <View accessible accessibilityLabel="오프라인">
            <Icon name="cloud-offline-outline" size={20} color={colors.sub} />
          </View>
        ) : null}
        <View style={styles.actions}>
          {onEdit ? (
            <Pressable
              onPress={onEdit}
              style={({ pressed }) => [styles.button, box, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="일정 편집"
            >
              <Icon name="create-outline" size={22} color={colors.cobalt} />
            </Pressable>
          ) : null}
          {onExpense ? (
            <Pressable
              onPress={onExpense}
              style={({ pressed }) => [styles.button, box, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={expenseLabel}
            >
              <Icon name="cash" size={22} color={colors.success} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onEmergency}
            style={({ pressed }) => [styles.button, box, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="긴급"
          >
            <Icon name="medkit" size={22} color={colors.danger} />
          </Pressable>
        </View>
      </View>
      {open && many ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tripRow} contentContainerStyle={styles.trips}>
          {trips.map((t) => (
            <Chip
              key={t.id}
              label={shortTitle(t.title)}
              selected={t.id === tripId}
              onPress={() => {
                setOpen(false);
                onSelectTrip(t.id);
              }}
            />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  title: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  text: { ...type.title, flexShrink: 1 },
  actions: { flexDirection: 'row' },
  button: { alignItems: 'center', justifyContent: 'center' },
  tripRow: { flexGrow: 0 },
  trips: { gap: space.sm },
  pressed: { opacity: 0.6 }
});
